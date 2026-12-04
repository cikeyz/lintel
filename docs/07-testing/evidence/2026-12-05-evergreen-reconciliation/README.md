# Evergreen baseline reconciliation

Date: 2026-12-05. Scope: issue #139, draft PR #158, Rence's review after #146 merges into main. Requirement: existing NFR-USE-001 and the design-language contrast quality floor. No API, schema, dependency or requirement change.

## Integration

The branch merges main at `2dc32d47d5c976ab14900e45052af1efe4e4243d` without rewriting history. The eleven brand colour roles match the active Narra Evergreen theme. Everything from the status-role block to the end of `tokens.css` is byte-for-byte identical to main, including Figtree, DM Sans, card and floating shadows, grid and beam patterns, and Tailwind mappings. Both #138 and #139 entries remain under Unreleased.

The existing under-floor sanity test remains present. All 33 component pairs and their floors are unchanged. The exception list is removed; base, shipped and alternative theme checks must all pass. Documentation reflects the active logo, generated icons, manifest, browser theme colour and Evergreen import.

## Observed checks

Environment: Windows, Node v26.1.0, Python 3.14. Locked packages install with `npm ci --prefix web --ignore-scripts --no-audit --no-fund` (198 packages).

`npm --prefix web test` includes the contrast and brand suites:

```text
Test Files  30 passed (30)
     Tests  239 passed (239)
Duration  58.46s
```

Direct measurement with the unchanged `web/scripts/theme.ts` and the test's 33 pairs:

```text
current: 33/33 pairs pass; []
live: 33/33 pairs pass; []
narra-evergreen: 33/33 pairs pass; []
narra-gold: 33/33 pairs pass; []
Base matches Narra Evergreen: true
```

`npm --prefix web run build` includes `tsc --noEmit`:

```text
vite v8.3.4 building client environment for production...
built in 2.01s
```

`npm --prefix web run contract:check`:

```json
{"check":"web contract types","source":"contracts/openapi.yaml","inSync":true}
```

The initial contract check fails inside its schema-generation child process using the sandbox's default temporary directory. Repeating with TEMP and TMP set to the writable workspace succeeds, with no source change.

`python -X utf8 -m unittest discover -s scripts -v`:

```text
Ran 10 tests in 0.144s
OK
```

`python -X utf8 scripts/check_baseline.py`:

```json
{"errors": [], "passed": true, "database_tests": "not executed", "G1": "review and sign-off not recorded"}
```

Python's default Windows encoding initially misreads UTF-8 evidence text and reports two false em-dash errors in unchanged files. UTF-8 mode reads the repository correctly and passes both docs-baseline commands. The validator and those evidence files remain unchanged.

`git diff --check --cached` reports no whitespace errors. npm emits an environment proxy configuration warning; the recorded successful checks still complete.

## Limits

The checks do not constitute a manual WCAG audit, screenshot critique or database/application acceptance run. Carl and CODEOWNERS approval remain pending; the PR stays draft. The separate brand usage guide remains a follow-up. Publishing requires working GitHub write access; local results do not establish a CI pass on the remote PR head.
