# Reference (Vendored Evidence Pack)

Frozen source-of-truth evidence vendored into this repo on 2026-10-05 so the
project is self-contained. Policy: frozen snapshot; authoritative live copies
stay outside this repo; do not edit these copies.

## Subtrees

| Subtree | What it is | Provenance (source, Vendored 2026-10-05) | Files | Bytes |
|---|---|---|---|---|
| `course-im/` | CMPE 453 Database Systems Implementation Instructional Material: full markdown, original PDF, verbatim `MDs/` chapter chunks, course README | `D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Course-Materials\IM` | 14 | 1,817,768 |
| `course-skills/` | DBMS student-agent skills used as course-content sources: `dbms-activity` (activity workflow) and `dbms-knowledge` (knowledge base) | `D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\.agents\skills` | 4 | 10,413 |
| `historical/` | Frozen per-group materials from before the project fusion: `01-RENTRACK-Group4/` (PRD, data model, billing math, ERD/DDL, data dictionary, migrations, billing engine, testing plan), `02-DORMCARE-Group5/` (proposal), `03-Joint-Concept/` (shared concept note) | `D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Project\01-RENTRACK-Group4`, `...\02-DORMCARE-Group5`, `...\03-Joint-Concept` | 13 | 94,216 |
| `planning-snapshot/` | Point-in-time copy of the DBMS planning tree: merged-project blueprint (v1 and v2), branding, consolidation, master plan, Phase 1 reviews | `D:\OneDrive\Documents\University\4th-Year\1st-Sem\.commandcode\plans` | 112 | 3,454,504 |
| `course-slides/` | Course lesson decks referenced by governance rules (Lesson-02 chapter on ER modeling and cardinality) | `D:\OneDrive\Documents\University\4th-Year\1st-Sem\DBMS\Course-Materials\PPT-Slides` | 2 | 23,183 |

Totals: 145 files, 5,400,084 bytes (subtree contents; excludes this manifest
itself). Each subtree carries its own
`VENDORED-NOTE.md` restating provenance and the frozen policy.

## Skip Log (deliberately not vendored)

- 22MB DORMCARE PDF (binary deck too large for the repo)
- Group-4 RENTRACK PDF deck
- Joint-Concept docx/pdf binaries
- Non-DBMS plan trees: `ALERTO-*`, `SPPQ-*`
- Foreign plans (other courses/semesters)
- Uncited binaries (images, archives, executables not referenced by docs)
- xlsx duplicate of the source workbook (markdown extract is vendored instead)
