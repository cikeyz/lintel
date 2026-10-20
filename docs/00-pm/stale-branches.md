# Stale branches - 2026-10-20

Listed for CK to decide; nothing has been deleted. Counts are against main at
cd2867d (`git rev-list --left-right --count origin/main...origin/<branch>`),
read 2026-10-20.

| Branch | Head | Behind main | Ahead of main | What the ahead commits are | Content on main |
|---|---|---|---|---|---|
| feat/ck-app-foundation | 1259a7c (2026-10-16) | 88 | 3 | 5353a80 app foundation, 6c594c7 evidence and status, 1259a7c PR7 link | [PR7](https://github.com/cikeyz/lintel/pull/7) landed as the squash commit c173982; `git diff 1259a7c c173982` is empty |
| feat/ck-pg16-data-foundation | d0e2336 (2026-10-13) | 89 | 2 | e1d7b26 PG16 foundation, d0e2336 draft link | [PR6](https://github.com/cikeyz/lintel/pull/6) landed as the squash commit 8a5c89d; `git diff d0e2336 8a5c89d` is empty |

The ahead commits are the pre-squash history of PR6 and PR7, so their trees
already match commits on main and deleting either branch loses no content.
GitHub lists both PRs as closed, not merged. Keeping or deleting the
branches is CK's call.
