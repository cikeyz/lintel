import test from "node:test";
import assert from "node:assert/strict";
import {
  PROJECT_ID,
  receiptMarker,
  evaluateBlockedItem,
  findPendingTodoNotification,
  buildNotificationComment,
  parseLoginList,
  reconcileProject,
} from "./unblock-notify.mjs";

const OTHER_PROJECT_ID = "PVT_kwHOChIYbM4Btng-";

test("parseLoginList strips @ prefixes, trims, and deduplicates case-insensitively", () => {
  assert.deepEqual(
    parseLoginList(" @cikeyz, Martina22O , cikeyz, , @CIKEYZ "),
    ["cikeyz", "Martina22O"],
  );
  assert.deepEqual(parseLoginList(""), []);
});

test("evaluateBlockedItem does not release #140-like card with no blockers and no unblock evidence", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: false,
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "AddedToProjectV2Event",
        id: "AT1",
        createdAt: "2026-11-29T20:28:28Z",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-11-29T20:37:29Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
    ],
  });

  assert.equal(result.shouldAdvance, false);
  assert.equal(result.reason, "no-unblock-evidence");
});

test("evaluateBlockedItem keeps card blocked while any native blocker remains open", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: true,
    blockedBy: [
      { number: 148, state: "CLOSED", closedAt: "2026-12-03T01:00:00Z", repo: "lintel-hq/lintel" },
      { number: 149, state: "OPEN", closedAt: null, repo: "lintel-hq/lintel" },
    ],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-11-30T16:38:04Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
    ],
  });

  assert.equal(result.shouldAdvance, false);
  assert.equal(result.reason, "open-blockers-remain");
});

test("evaluateBlockedItem advances card when all native blockers closed during blocking period", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: true,
    blockedBy: [
      { number: 148, state: "CLOSED", closedAt: "2026-12-03T02:00:00Z", repo: "lintel-hq/lintel" },
    ],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-11-30T16:38:04Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
    ],
  });

  assert.equal(result.shouldAdvance, true);
  assert.equal(result.reason, "blockers-closed");
  assert.deepEqual(result.resolvedBlockers, [{ number: 148, repo: "lintel-hq/lintel" }]);
});

test("evaluateBlockedItem does not advance manually re-blocked card whose only blockers closed earlier", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: true,
    blockedBy: [
      { number: 148, state: "CLOSED", closedAt: "2026-12-01T02:00:00Z", repo: "lintel-hq/lintel" },
    ],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-12-03T05:00:00Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
    ],
  });

  assert.equal(result.shouldAdvance, false);
  assert.equal(result.reason, "no-unblock-evidence");
});

test("evaluateBlockedItem advances card when last native dependency was removed during blocking period", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: true,
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-12-02T10:00:00Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "BlockedByRemovedEvent",
        id: "BBR1",
        createdAt: "2026-12-03T01:00:00Z",
        blockingIssue: { number: 145, state: "OPEN" },
      },
    ],
  });

  assert.equal(result.shouldAdvance, true);
  assert.equal(result.reason, "dependency-removed");
});

test("evaluateBlockedItem advances card when blocked label was removed during blocking period", () => {
  const result = evaluateBlockedItem({
    projectId: PROJECT_ID,
    hasBlockedLabel: false,
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC1",
        createdAt: "2026-12-02T10:00:00Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "UnlabeledEvent",
        id: "UL1",
        createdAt: "2026-12-03T01:00:00Z",
        label: { name: "blocked" },
      },
    ],
  });

  assert.equal(result.shouldAdvance, true);
  assert.equal(result.reason, "label-removed");
});

test("findPendingTodoNotification ignores transitions on another project or before rollout", () => {
  const beforeRollout = findPendingTodoNotification({
    projectId: PROJECT_ID,
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_OLD",
        createdAt: "2026-12-01T10:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_OTHER",
        createdAt: "2026-12-03T10:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: OTHER_PROJECT_ID },
      },
    ],
    comments: [],
  });

  assert.equal(beforeRollout.shouldNotify, false);
  assert.equal(beforeRollout.reason, "before-rollout");
});

test("findPendingTodoNotification refuses notification if open blockers still exist after manual drag", () => {
  const result = findPendingTodoNotification({
    projectId: PROJECT_ID,
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    blockedBy: [{ number: 148, state: "OPEN", closedAt: null, repo: "lintel-hq/lintel" }],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_MANUAL",
        createdAt: "2026-12-03T01:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
    ],
    comments: [],
  });

  assert.equal(result.shouldNotify, false);
  assert.equal(result.reason, "open-blockers-remain");
});

test("findPendingTodoNotification deduplicates only against bot-authored receipt comments and allows fresh alert after reblock", () => {
  const spoofedByUser = findPendingTodoNotification({
    projectId: PROJECT_ID,
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_T1",
        createdAt: "2026-12-03T01:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
    ],
    comments: [
      {
        id: "C1",
        author: { __typename: "User", login: "someone" },
        body: `spoof ${receiptMarker("SC_T1")}`,
      },
    ],
  });
  assert.equal(spoofedByUser.shouldNotify, true);

  const alreadyNotified = findPendingTodoNotification({
    projectId: PROJECT_ID,
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_T1",
        createdAt: "2026-12-03T01:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
    ],
    comments: [
      {
        id: "C2",
        author: { __typename: "Bot", login: "github-actions" },
        body: `Ready!\n${receiptMarker("SC_T1")}`,
      },
    ],
  });
  assert.equal(alreadyNotified.shouldNotify, false);
  assert.equal(alreadyNotified.reason, "already-notified");

  const reblockedThenUnblocked = findPendingTodoNotification({
    projectId: PROJECT_ID,
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    blockedBy: [],
    timelineEvents: [
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_T1",
        createdAt: "2026-12-03T01:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_REBLOCK",
        createdAt: "2026-12-04T01:00:00Z",
        previousStatus: "Todo",
        status: "Blocked",
        project: { id: PROJECT_ID },
      },
      {
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_T2",
        createdAt: "2026-12-05T01:00:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      },
    ],
    comments: [
      {
        id: "C2",
        author: { __typename: "Bot", login: "github-actions" },
        body: `Ready!\n${receiptMarker("SC_T1")}`,
      },
    ],
  });
  assert.equal(reblockedThenUnblocked.shouldNotify, true);
  assert.equal(reblockedThenUnblocked.transitionEventId, "SC_T2");
});

test("buildNotificationComment mentions assignees, deduplicates CC logins, and includes receipt marker", () => {
  const body = buildNotificationComment({
    projectUrl: "https://github.com/orgs/lintel-hq/projects/1",
    assignees: ["zeyniel", "cikeyz"],
    ccLogins: ["cikeyz", "renceeyy"],
    reason: "blockers-closed",
    resolvedBlockers: [{ number: 148, repo: "lintel-hq/lintel" }],
    repo: "lintel-hq/lintel",
    transitionEventId: "PVTISC_123",
  });

  assert.match(body, /@zeyniel @cikeyz/);
  assert.match(body, /CC: @renceeyy/);
  assert.doesNotMatch(body, /CC:.*@cikeyz/);
  assert.match(body, /#148/);
  assert.ok(body.includes(receiptMarker("PVTISC_123")));
});

test("reconcileProject advances unblocked card, removes blocked label, posts receipt comment, and recovers on retry", async () => {
  const mutations = [];
  const removedLabels = [];
  const postedComments = [];

  let currentStatus = "Blocked";
  let currentLabels = ["enhancement", "blocked"];
  let timeline = [
    {
      __typename: "ProjectV2ItemStatusChangedEvent",
      id: "SC_BLOCK",
      createdAt: "2026-11-30T16:38:04Z",
      previousStatus: "Todo",
      status: "Blocked",
      project: { id: PROJECT_ID },
    },
  ];
  let comments = [];

  const mockApi = {
    async fetchProject() {
      return {
        id: PROJECT_ID,
        url: "https://github.com/orgs/lintel-hq/projects/1",
        statusFieldId: "FIELD_STATUS",
        blockedOptionId: "OPT_BLOCKED",
        todoOptionId: "OPT_TODO",
        items: [
          {
            id: "ITEM_149",
            isArchived: false,
            statusName: currentStatus,
            issue: {
              id: "ISSUE_149",
              number: 149,
              title: "BE-X3",
              state: "OPEN",
              repo: "lintel-hq/lintel",
              labels: [...currentLabels],
              assignees: ["zeyniel"],
            },
          },
        ],
      };
    },
    async fetchIssueDetails() {
      return {
        blockedBy: [
          { number: 148, state: "CLOSED", closedAt: "2026-12-03T01:00:00Z", repo: "lintel-hq/lintel" },
        ],
        timelineEvents: [...timeline],
        comments: [...comments],
      };
    },
    async fetchItemStatus() {
      return currentStatus;
    },
    async setItemStatus({ itemId, optionId }) {
      mutations.push({ itemId, optionId });
      currentStatus = "Todo";
      timeline.push({
        __typename: "ProjectV2ItemStatusChangedEvent",
        id: "SC_TODO_NEW",
        createdAt: "2026-12-03T01:05:00Z",
        previousStatus: "Blocked",
        status: "Todo",
        project: { id: PROJECT_ID },
      });
    },
    async removeBlockedLabel(issueNumber) {
      removedLabels.push(issueNumber);
      currentLabels = currentLabels.filter((l) => l !== "blocked");
    },
    async postComment(issueNumber, body) {
      postedComments.push({ issueNumber, body });
      comments.push({
        id: `C_${postedComments.length}`,
        author: { __typename: "Bot", login: "github-actions" },
        body,
      });
    },
  };

  const config = {
    projectId: PROJECT_ID,
    repo: "lintel-hq/lintel",
    rolloutStartedAt: "2026-12-02T15:00:00Z",
    ccLogins: ["cikeyz"],
    dryRun: false,
    transitionPollAttempts: 2,
    transitionPollDelayMs: 0,
  };

  const firstRun = await reconcileProject({ api: mockApi, config, logger: () => {} });
  assert.equal(firstRun.advanced.length, 1);
  assert.equal(firstRun.notified.length, 1);
  assert.equal(mutations.length, 1);
  assert.deepEqual(removedLabels, [149]);
  assert.equal(postedComments.length, 1);
  assert.ok(postedComments[0].body.includes(receiptMarker("SC_TODO_NEW")));
  assert.match(postedComments[0].body, /@zeyniel/);
  assert.match(postedComments[0].body, /CC: @cikeyz/);

  // Re-running immediately must be a no-op (zero duplicate notifications).
  const secondRun = await reconcileProject({ api: mockApi, config, logger: () => {} });
  assert.equal(secondRun.advanced.length, 0);
  assert.equal(secondRun.notified.length, 0);
  assert.equal(postedComments.length, 1);

  // Crash recovery: if comment was lost while card is already Todo, next run posts once.
  comments = [];
  const recoveryRun = await reconcileProject({ api: mockApi, config, logger: () => {} });
  assert.equal(recoveryRun.advanced.length, 0);
  assert.equal(recoveryRun.notified.length, 1);
  assert.equal(postedComments.length, 2);
  assert.ok(postedComments[1].body.includes(receiptMarker("SC_TODO_NEW")));
});
