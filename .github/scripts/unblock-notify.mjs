import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ORG = "lintel-hq";
export const PROJECT_NUMBER = 1;
export const PROJECT_ID = "PVT_kwDOFZyGwc4BtxYt";
export const PROJECT_URL = `https://github.com/orgs/${PROJECT_ORG}/projects/${PROJECT_NUMBER}`;
export const DEFAULT_REPO = "lintel-hq/lintel";
export const DEFAULT_ROLLOUT_STARTED_AT = "2026-12-02T15:00:00Z";
export const BLOCKED_LABEL = "blocked";
export const BLOCKED_STATUS = "Blocked";
export const TODO_STATUS = "Todo";

const GITHUB_API_BASE = "https://api.github.com";

export function receiptMarker(transitionEventId) {
  return `<!-- lintel-unblock-receipt: ${transitionEventId} -->`;
}

export function parseLoginList(raw) {
  if (!raw) return [];
  const seen = new Set();
  const logins = [];
  for (const part of String(raw).split(",")) {
    const cleaned = part.trim().replace(/^@+/, "");
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    logins.push(cleaned);
  }
  return logins;
}

function parseIsoMs(value) {
  if (!value) return Number.NaN;
  return Date.parse(value);
}

function getProjectStatusEvents(timelineEvents, projectId) {
  return timelineEvents.filter(
    (event) =>
      event?.__typename === "ProjectV2ItemStatusChangedEvent" &&
      event?.project?.id === projectId,
  );
}

function getLatestBlockedSince(timelineEvents, projectId) {
  const statusEvents = getProjectStatusEvents(timelineEvents, projectId);
  for (let i = statusEvents.length - 1; i >= 0; i -= 1) {
    if (statusEvents[i].status === BLOCKED_STATUS) {
      return statusEvents[i].createdAt ?? null;
    }
  }
  const addedEvents = timelineEvents.filter(
    (event) =>
      event?.__typename === "AddedToProjectV2Event" &&
      event?.project?.id === projectId,
  );
  if (addedEvents.length > 0) {
    return addedEvents[addedEvents.length - 1].createdAt ?? null;
  }
  return null;
}

function isAtOrAfter(timestamp, threshold) {
  if (!threshold) return true;
  const tsMs = parseIsoMs(timestamp);
  const thresholdMs = parseIsoMs(threshold);
  if (Number.isNaN(tsMs) || Number.isNaN(thresholdMs)) return false;
  return tsMs >= thresholdMs;
}

export function evaluateBlockedItem({
  projectId,
  hasBlockedLabel,
  blockedBy,
  timelineEvents,
}) {
  const openBlockers = blockedBy.filter((blocker) => blocker.state !== "CLOSED");
  if (openBlockers.length > 0) {
    return {
      shouldAdvance: false,
      reason: "open-blockers-remain",
      openBlockers,
      resolvedBlockers: [],
    };
  }

  const blockedSince = getLatestBlockedSince(timelineEvents, projectId);

  if (blockedBy.length > 0) {
    const closedDuringBlock = blockedBy.filter((blocker) =>
      isAtOrAfter(blocker.closedAt, blockedSince),
    );
    if (closedDuringBlock.length > 0) {
      return {
        shouldAdvance: true,
        reason: "blockers-closed",
        openBlockers: [],
        resolvedBlockers: blockedBy.map((b) => ({ number: b.number, repo: b.repo })),
      };
    }
  }

  if (blockedBy.length === 0) {
    const removedDuringBlock = timelineEvents.some(
      (event) =>
        event?.__typename === "BlockedByRemovedEvent" &&
        isAtOrAfter(event.createdAt, blockedSince),
    );
    if (removedDuringBlock) {
      return {
        shouldAdvance: true,
        reason: "dependency-removed",
        openBlockers: [],
        resolvedBlockers: [],
      };
    }
  }

  if (!hasBlockedLabel) {
    let lastBlockedLabelAction = null;
    for (const event of timelineEvents) {
      if (
        (event?.__typename === "LabeledEvent" || event?.__typename === "UnlabeledEvent") &&
        event?.label?.name?.toLowerCase() === BLOCKED_LABEL
      ) {
        lastBlockedLabelAction = event;
      }
    }
    if (
      lastBlockedLabelAction?.__typename === "UnlabeledEvent" &&
      isAtOrAfter(lastBlockedLabelAction.createdAt, blockedSince)
    ) {
      return {
        shouldAdvance: true,
        reason: "label-removed",
        openBlockers: [],
        resolvedBlockers: [],
      };
    }
  }

  return {
    shouldAdvance: false,
    reason: "no-unblock-evidence",
    openBlockers: [],
    resolvedBlockers: [],
  };
}

export function isBotReceiptComment(comment, transitionEventId) {
  if (!comment || typeof comment.body !== "string") return false;
  const authorType = comment.author?.__typename;
  const authorLogin = comment.author?.login;
  if (authorType !== "Bot" || authorLogin !== "github-actions") {
    return false;
  }
  return comment.body.includes(receiptMarker(transitionEventId));
}

export function findLatestBlockedToTodoEvent(timelineEvents, projectId) {
  const statusEvents = getProjectStatusEvents(timelineEvents, projectId);
  if (statusEvents.length === 0) return null;
  const latest = statusEvents[statusEvents.length - 1];
  if (latest.previousStatus !== BLOCKED_STATUS || latest.status !== TODO_STATUS) {
    return null;
  }
  return latest;
}

export function findPendingTodoNotification({
  projectId,
  rolloutStartedAt,
  blockedBy,
  timelineEvents,
  comments,
}) {
  const latest = findLatestBlockedToTodoEvent(timelineEvents, projectId);
  if (!latest) {
    return {
      shouldNotify: false,
      reason: "not-from-blocked",
      transitionEventId: null,
    };
  }

  if (!isAtOrAfter(latest.createdAt, rolloutStartedAt)) {
    return {
      shouldNotify: false,
      reason: "before-rollout",
      transitionEventId: latest.id,
    };
  }

  const openBlockers = blockedBy.filter((blocker) => blocker.state !== "CLOSED");
  if (openBlockers.length > 0) {
    return {
      shouldNotify: false,
      reason: "open-blockers-remain",
      transitionEventId: latest.id,
      openBlockers,
    };
  }

  const alreadyNotified = comments.some((comment) =>
    isBotReceiptComment(comment, latest.id),
  );
  if (alreadyNotified) {
    return {
      shouldNotify: false,
      reason: "already-notified",
      transitionEventId: latest.id,
    };
  }

  return {
    shouldNotify: true,
    reason: "ready-for-todo",
    transitionEventId: latest.id,
  };
}

function formatIssueRef(blocker, repo) {
  if (blocker.repo && blocker.repo !== repo) {
    return `${blocker.repo}#${blocker.number}`;
  }
  return `#${blocker.number}`;
}

export function buildNotificationComment({
  projectUrl = PROJECT_URL,
  assignees = [],
  ccLogins = [],
  reason,
  resolvedBlockers = [],
  repo = DEFAULT_REPO,
  transitionEventId,
}) {
  const normalizedAssignees = parseLoginList(assignees.join(","));
  const assigneeSet = new Set(normalizedAssignees.map((login) => login.toLowerCase()));
  const extraCc = parseLoginList(ccLogins.join(",")).filter(
    (login) => !assigneeSet.has(login.toLowerCase()),
  );

  const assigneeMentions =
    normalizedAssignees.length > 0
      ? normalizedAssignees.map((login) => `@${login}`).join(" ")
      : "No assignees listed yet";

  let detailLine = `This issue moved from **${BLOCKED_STATUS}** to **${TODO_STATUS}** with no open blockers remaining.`;
  if (reason === "blockers-closed" && resolvedBlockers.length > 0) {
    const refs = resolvedBlockers.map((b) => formatIssueRef(b, repo)).join(", ");
    detailLine = `All linked blocking issues are now closed (${refs}), and this card is now in **${TODO_STATUS}**.`;
  } else if (reason === "dependency-removed") {
    detailLine = `The remaining blocking dependency was removed, and this card is now in **${TODO_STATUS}**.`;
  } else if (reason === "label-removed") {
    detailLine = `The \`${BLOCKED_LABEL}\` label was cleared with no open blockers remaining, and this card is now in **${TODO_STATUS}**.`;
  }

  const lines = [
    `Ready for **${TODO_STATUS}** on [LINTEL Project #${PROJECT_NUMBER}](${projectUrl}): ${assigneeMentions}`,
    "",
    detailLine,
  ];

  if (extraCc.length > 0) {
    lines.push("", `CC: ${extraCc.map((login) => `@${login}`).join(" ")}`);
  }

  lines.push("", receiptMarker(transitionEventId));
  return lines.join("\n");
}

function sleep(ms) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function reconcileProject({ api, config, logger = console.log }) {
  const project = await api.fetchProject(config.projectId);
  if (!project || project.id !== config.projectId) {
    throw new Error(`Expected project ${config.projectId}, received ${project?.id ?? "none"}`);
  }
  if (!project.statusFieldId || !project.todoOptionId || !project.blockedOptionId) {
    throw new Error(
      `Project ${config.projectId} is missing Status field or Blocked/Todo options.`,
    );
  }

  const summary = {
    checked: 0,
    advanced: [],
    notified: [],
    skipped: [],
  };

  for (const item of project.items) {
    if (item.isArchived) continue;
    const issue = item.issue;
    if (!issue || issue.state !== "OPEN" || issue.repo !== config.repo) continue;
    if (item.statusName !== BLOCKED_STATUS && item.statusName !== TODO_STATUS) continue;

    summary.checked += 1;
    const hasBlockedLabel = issue.labels.some(
      (name) => name.toLowerCase() === BLOCKED_LABEL,
    );

    const details = await api.fetchIssueDetails(issue.number);

    if (item.statusName === BLOCKED_STATUS) {
      const decision = evaluateBlockedItem({
        projectId: config.projectId,
        hasBlockedLabel,
        blockedBy: details.blockedBy,
        timelineEvents: details.timelineEvents,
      });

      if (!decision.shouldAdvance) {
        logger(`#${issue.number} [Blocked]: skip (${decision.reason})`);
        summary.skipped.push({ number: issue.number, status: BLOCKED_STATUS, reason: decision.reason });
        continue;
      }

      if (config.dryRun) {
        logger(
          `#${issue.number} [Blocked -> Todo] (dry-run): would advance (${decision.reason}), remove '${BLOCKED_LABEL}'=${hasBlockedLabel}, notify assignees=[${issue.assignees.join(", ")}] cc=[${config.ccLogins.join(", ")}]`,
        );
        summary.advanced.push({ number: issue.number, reason: decision.reason, dryRun: true });
        summary.notified.push({ number: issue.number, reason: decision.reason, dryRun: true });
        continue;
      }

      const freshStatus = await api.fetchItemStatus(item.id);
      if (freshStatus !== BLOCKED_STATUS) {
        logger(
          `#${issue.number}: status changed concurrently to '${freshStatus ?? "none"}'; skipping move`,
        );
        summary.skipped.push({ number: issue.number, status: freshStatus, reason: "concurrent-status-change" });
        continue;
      }

      const previousTransitionId =
        findLatestBlockedToTodoEvent(details.timelineEvents, config.projectId)?.id ?? null;

      await api.setItemStatus({
        projectId: config.projectId,
        itemId: item.id,
        fieldId: project.statusFieldId,
        optionId: project.todoOptionId,
      });
      summary.advanced.push({ number: issue.number, reason: decision.reason });
      logger(`#${issue.number}: moved Project #${PROJECT_NUMBER} status Blocked -> Todo (${decision.reason})`);

      if (hasBlockedLabel) {
        await api.removeBlockedLabel(issue.number);
        logger(`#${issue.number}: removed '${BLOCKED_LABEL}' label`);
      }

      let transitionEvent = null;
      let latestDetails = details;
      const attempts = config.transitionPollAttempts ?? 5;
      const delayMs = config.transitionPollDelayMs ?? 1500;
      for (let attempt = 1; attempt <= attempts; attempt += 1) {
        if (attempt > 1) await sleep(delayMs);
        latestDetails = await api.fetchIssueDetails(issue.number);
        const candidate = findLatestBlockedToTodoEvent(
          latestDetails.timelineEvents,
          config.projectId,
        );
        if (candidate && candidate.id !== previousTransitionId) {
          transitionEvent = candidate;
          break;
        }
      }

      if (!transitionEvent) {
        throw new Error(
          `Moved #${issue.number} to Todo but did not observe new ProjectV2ItemStatusChangedEvent after ${attempts} attempts; next run will recover notification.`,
        );
      }

      const alreadyNotified = latestDetails.comments.some((comment) =>
        isBotReceiptComment(comment, transitionEvent.id),
      );
      if (alreadyNotified) {
        logger(`#${issue.number}: receipt ${transitionEvent.id} already present; skipping comment`);
        summary.skipped.push({ number: issue.number, status: TODO_STATUS, reason: "already-notified" });
        continue;
      }

      const body = buildNotificationComment({
        projectUrl: project.url ?? PROJECT_URL,
        assignees: issue.assignees,
        ccLogins: config.ccLogins,
        reason: decision.reason,
        resolvedBlockers: decision.resolvedBlockers,
        repo: config.repo,
        transitionEventId: transitionEvent.id,
      });
      await api.postComment(issue.number, body);
      summary.notified.push({
        number: issue.number,
        reason: decision.reason,
        transitionEventId: transitionEvent.id,
      });
      logger(`#${issue.number}: posted notification comment (receipt ${transitionEvent.id})`);
      continue;
    }

    // item.statusName === TODO_STATUS
    const pending = findPendingTodoNotification({
      projectId: config.projectId,
      rolloutStartedAt: config.rolloutStartedAt,
      blockedBy: details.blockedBy,
      timelineEvents: details.timelineEvents,
      comments: details.comments,
    });

    if (!pending.shouldNotify) {
      logger(`#${issue.number} [Todo]: skip (${pending.reason})`);
      summary.skipped.push({ number: issue.number, status: TODO_STATUS, reason: pending.reason });
      continue;
    }

    if (config.dryRun) {
      logger(
        `#${issue.number} [Todo] (dry-run): would remove '${BLOCKED_LABEL}'=${hasBlockedLabel} and notify assignees=[${issue.assignees.join(", ")}] cc=[${config.ccLogins.join(", ")}] (receipt ${pending.transitionEventId})`,
      );
      summary.notified.push({
        number: issue.number,
        reason: pending.reason,
        transitionEventId: pending.transitionEventId,
        dryRun: true,
      });
      continue;
    }

    if (hasBlockedLabel) {
      await api.removeBlockedLabel(issue.number);
      logger(`#${issue.number}: removed '${BLOCKED_LABEL}' label`);
    }

    const body = buildNotificationComment({
      projectUrl: project.url ?? PROJECT_URL,
      assignees: issue.assignees,
      ccLogins: config.ccLogins,
      reason: details.blockedBy.length > 0 ? "blockers-closed" : "manual-todo",
      resolvedBlockers: details.blockedBy.map((b) => ({ number: b.number, repo: b.repo })),
      repo: config.repo,
      transitionEventId: pending.transitionEventId,
    });
    await api.postComment(issue.number, body);
    summary.notified.push({
      number: issue.number,
      reason: pending.reason,
      transitionEventId: pending.transitionEventId,
    });
    logger(`#${issue.number}: posted notification comment (receipt ${pending.transitionEventId})`);
  }

  return summary;
}

export function createAppJwt(appId, privateKeyPem, nowSeconds = Math.floor(Date.now() / 1000)) {
  const normalizedPem = String(privateKeyPem).replace(/\\n/g, "\n").trim();
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iat: nowSeconds - 60,
      exp: nowSeconds + 9 * 60,
      iss: String(appId).trim(),
    }),
  ).toString("base64url");
  const unsigned = `${header}.${payload}`;
  const signature = crypto
    .createSign("RSA-SHA256")
    .update(unsigned)
    .end()
    .sign(normalizedPem)
    .toString("base64url");
  return `${unsigned}.${signature}`;
}

async function githubRest(fetchImpl, token, endpoint, { method = "GET", body, allowNotFound = false } = {}) {
  const response = await fetchImpl(`${GITHUB_API_BASE}${endpoint}`, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "lintel-unblock-notify",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (allowNotFound && response.status === 404) {
    return null;
  }

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`GitHub REST ${method} ${endpoint} failed (${response.status}): ${text}`);
  }
  return text ? JSON.parse(text) : null;
}

async function githubGraphql(fetchImpl, token, query, variables) {
  const response = await fetchImpl(`${GITHUB_API_BASE}/graphql`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "lintel-unblock-notify",
    },
    body: JSON.stringify({ query, variables }),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`GitHub GraphQL failed (${response.status}): ${text}`);
  }
  const parsed = JSON.parse(text);
  if (parsed.errors && parsed.errors.length > 0) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(parsed.errors)}`);
  }
  return parsed.data;
}

export async function resolveProjectToken(env, fetchImpl = fetch) {
  const appId = env.PROJECT_APP_ID?.trim();
  const privateKey = env.PROJECT_APP_PRIVATE_KEY?.trim();

  if (appId && privateKey) {
    const jwt = createAppJwt(appId, privateKey);
    let installationId = env.PROJECT_APP_INSTALLATION_ID?.trim();
    if (!installationId) {
      const installation = await githubRest(
        fetchImpl,
        jwt,
        `/orgs/${PROJECT_ORG}/installation`,
      );
      installationId = String(installation.id);
    }

    const tokenResp = await githubRest(
      fetchImpl,
      jwt,
      `/app/installations/${installationId}/access_tokens`,
      {
        method: "POST",
        body: {
          permissions: {
            organization_projects: "write",
            issues: "read",
          },
        },
      },
    );
    return tokenResp.token;
  }

  if (env.PROJECT_TOKEN?.trim()) {
    return env.PROJECT_TOKEN.trim();
  }

  throw new Error(
    "Missing project credentials. Configure org GitHub App secrets PROJECT_APP_ID and PROJECT_APP_PRIVATE_KEY (recommended), or PROJECT_TOKEN with organization project scope.",
  );
}

export function createGitHubApi({ projectToken, repoToken, repo, fetchImpl = fetch }) {
  const [owner, name] = repo.split("/");

  return {
    async fetchProject(projectId) {
      const items = [];
      let cursor = null;
      let projectMeta = null;

      while (true) {
        const data = await githubGraphql(
          fetchImpl,
          projectToken,
          `
          query($projectId: ID!, $cursor: String) {
            node(id: $projectId) {
              ... on ProjectV2 {
                id
                url
                field(name: "Status") {
                  ... on ProjectV2SingleSelectField {
                    id
                    options { id name }
                  }
                }
                items(first: 100, after: $cursor) {
                  pageInfo { hasNextPage endCursor }
                  nodes {
                    id
                    isArchived
                    fieldValueByName(name: "Status") {
                      ... on ProjectV2ItemFieldSingleSelectValue { name }
                    }
                    content {
                      __typename
                      ... on Issue {
                        id
                        number
                        title
                        state
                        repository { nameWithOwner }
                        labels(first: 50) { nodes { name } }
                        assignees(first: 50) { nodes { login } }
                      }
                    }
                  }
                }
              }
            }
          }`,
          { projectId, cursor },
        );

        const node = data.node;
        if (!node) return null;

        if (!projectMeta) {
          const options = node.field?.options ?? [];
          projectMeta = {
            id: node.id,
            url: node.url,
            statusFieldId: node.field?.id ?? null,
            todoOptionId: options.find((o) => o.name === TODO_STATUS)?.id ?? null,
            blockedOptionId: options.find((o) => o.name === BLOCKED_STATUS)?.id ?? null,
          };
        }

        for (const itemNode of node.items.nodes) {
          const content = itemNode.content;
          items.push({
            id: itemNode.id,
            isArchived: Boolean(itemNode.isArchived),
            statusName: itemNode.fieldValueByName?.name ?? null,
            issue:
              content?.__typename === "Issue"
                ? {
                    id: content.id,
                    number: content.number,
                    title: content.title,
                    state: content.state,
                    repo: content.repository?.nameWithOwner ?? "",
                    labels: (content.labels?.nodes ?? []).map((l) => l.name),
                    assignees: (content.assignees?.nodes ?? []).map((a) => a.login),
                  }
                : null,
          });
        }

        if (!node.items.pageInfo.hasNextPage) break;
        cursor = node.items.pageInfo.endCursor;
      }

      return { ...projectMeta, items };
    },

    async fetchIssueDetails(issueNumber) {
      const blockedBy = [];
      let blockedCursor = null;
      while (true) {
        const data = await githubGraphql(
          fetchImpl,
          projectToken,
          `
          query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
            repository(owner: $owner, name: $name) {
              issue(number: $number) {
                blockedBy(first: 100, after: $cursor) {
                  pageInfo { hasNextPage endCursor }
                  nodes {
                    number
                    state
                    closedAt
                    repository { nameWithOwner }
                  }
                }
              }
            }
          }`,
          { owner, name, number: issueNumber, cursor: blockedCursor },
        );

        const conn = data.repository?.issue?.blockedBy;
        if (!conn) break;
        for (const node of conn.nodes) {
          blockedBy.push({
            number: node.number,
            state: node.state,
            closedAt: node.closedAt,
            repo: node.repository?.nameWithOwner ?? "",
          });
        }
        if (!conn.pageInfo.hasNextPage) break;
        blockedCursor = conn.pageInfo.endCursor;
      }

      const timelineEvents = [];
      let timelineCursor = null;
      while (true) {
        const data = await githubGraphql(
          fetchImpl,
          projectToken,
          `
          query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
            repository(owner: $owner, name: $name) {
              issue(number: $number) {
                timelineItems(
                  first: 100,
                  after: $cursor,
                  itemTypes: [
                    ADDED_TO_PROJECT_V2_EVENT,
                    PROJECT_V2_ITEM_STATUS_CHANGED_EVENT,
                    BLOCKED_BY_ADDED_EVENT,
                    BLOCKED_BY_REMOVED_EVENT,
                    LABELED_EVENT,
                    UNLABELED_EVENT
                  ]
                ) {
                  pageInfo { hasNextPage endCursor }
                  nodes {
                    __typename
                    ... on ProjectV2ItemStatusChangedEvent {
                      id
                      createdAt
                      previousStatus
                      status
                      project { id }
                    }
                    ... on AddedToProjectV2Event {
                      id
                      createdAt
                      project { id }
                    }
                    ... on BlockedByAddedEvent {
                      id
                      createdAt
                      blockingIssue { number state }
                    }
                    ... on BlockedByRemovedEvent {
                      id
                      createdAt
                      blockingIssue { number state }
                    }
                    ... on LabeledEvent {
                      id
                      createdAt
                      label { name }
                    }
                    ... on UnlabeledEvent {
                      id
                      createdAt
                      label { name }
                    }
                  }
                }
              }
            }
          }`,
          { owner, name, number: issueNumber, cursor: timelineCursor },
        );

        const conn = data.repository?.issue?.timelineItems;
        if (!conn) break;
        for (const node of conn.nodes) {
          if (node) timelineEvents.push(node);
        }
        if (!conn.pageInfo.hasNextPage) break;
        timelineCursor = conn.pageInfo.endCursor;
      }

      const comments = [];
      let commentsCursor = null;
      while (true) {
        const data = await githubGraphql(
          fetchImpl,
          projectToken,
          `
          query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
            repository(owner: $owner, name: $name) {
              issue(number: $number) {
                comments(first: 100, after: $cursor) {
                  pageInfo { hasNextPage endCursor }
                  nodes {
                    id
                    body
                    createdAt
                    author {
                      __typename
                      login
                    }
                  }
                }
              }
            }
          }`,
          { owner, name, number: issueNumber, cursor: commentsCursor },
        );

        const conn = data.repository?.issue?.comments;
        if (!conn) break;
        for (const node of conn.nodes) {
          if (node) comments.push(node);
        }
        if (!conn.pageInfo.hasNextPage) break;
        commentsCursor = conn.pageInfo.endCursor;
      }

      return { blockedBy, timelineEvents, comments };
    },

    async fetchItemStatus(itemId) {
      const data = await githubGraphql(
        fetchImpl,
        projectToken,
        `
        query($itemId: ID!) {
          node(id: $itemId) {
            ... on ProjectV2Item {
              isArchived
              fieldValueByName(name: "Status") {
                ... on ProjectV2ItemFieldSingleSelectValue { name }
              }
            }
          }
        }`,
        { itemId },
      );
      if (data.node?.isArchived) return null;
      return data.node?.fieldValueByName?.name ?? null;
    },

    async setItemStatus({ projectId, itemId, fieldId, optionId }) {
      if (projectId !== PROJECT_ID) {
        throw new Error(`Refusing to write to unauthorized project ${projectId}`);
      }
      await githubGraphql(
        fetchImpl,
        projectToken,
        `
        mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $optionId: String!) {
          updateProjectV2ItemFieldValue(
            input: {
              projectId: $projectId,
              itemId: $itemId,
              fieldId: $fieldId,
              value: { singleSelectOptionId: $optionId }
            }
          ) {
            projectV2Item { id }
          }
        }`,
        { projectId, itemId, fieldId, optionId },
      );
    },

    async removeBlockedLabel(issueNumber) {
      await githubRest(
        fetchImpl,
        repoToken,
        `/repos/${owner}/${name}/issues/${issueNumber}/labels/${encodeURIComponent(BLOCKED_LABEL)}`,
        { method: "DELETE", allowNotFound: true },
      );
    },

    async postComment(issueNumber, body) {
      await githubRest(
        fetchImpl,
        repoToken,
        `/repos/${owner}/${name}/issues/${issueNumber}/comments`,
        { method: "POST", body: { body } },
      );
    },
  };
}

function writeStepSummary(summary, dryRun) {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  const lines = [
    `### Unblocked Issue Notification Run${dryRun ? " (dry-run)" : ""}`,
    "",
    `- Checked open Blocked/Todo cards on Project #${PROJECT_NUMBER}: **${summary.checked}**`,
    `- Advanced \`Blocked -> Todo\`: **${summary.advanced.length}**`,
    `- Posted assignee notifications: **${summary.notified.length}**`,
    `- Skipped: **${summary.skipped.length}**`,
  ];
  if (summary.notified.length > 0) {
    lines.push(
      "",
      `Notified issues: ${summary.notified.map((n) => `#${n.number} (${n.reason})`).join(", ")}`,
    );
  }
  lines.push("");
  fs.appendFileSync(summaryPath, lines.join("\n"));
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const dryRun = args.has("--dry-run") || process.env.DRY_RUN === "true";
  const repo = process.env.GITHUB_REPOSITORY || DEFAULT_REPO;
  const rolloutStartedAt = process.env.UNBLOCK_ROLLOUT_AT || DEFAULT_ROLLOUT_STARTED_AT;
  const ccLogins = parseLoginList(process.env.UNBLOCK_CC_LOGINS || "");

  const projectToken = await resolveProjectToken(process.env);
  const repoToken = process.env.GITHUB_TOKEN || projectToken;
  if (!dryRun && !repoToken) {
    throw new Error("Missing GITHUB_TOKEN for repository label/comment updates.");
  }

  const api = createGitHubApi({ projectToken, repoToken, repo });
  const summary = await reconcileProject({
    api,
    config: {
      projectId: PROJECT_ID,
      repo,
      rolloutStartedAt,
      ccLogins,
      dryRun,
    },
  });

  writeStepSummary(summary, dryRun);
  console.log(JSON.stringify(summary, null, 2));
}

const isEntrypoint =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
