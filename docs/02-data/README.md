# 02-data - Lintel

Status: reviewed baseline, 2026-10-13; isolated PG16 foundation execution is captured. Formal G1/G2 sign-off and application acceptance remain pending.

- [erd-draft.md](erd-draft.md)
- [erd.dbml](erd.dbml)
- [schema-rulings.md](schema-rulings.md)
- [data-dictionary.md](data-dictionary.md)
- [constraints-index.md](constraints-index.md)
- [normalization.md](normalization.md)
- [merge-log.md](merge-log.md)
- [snapshots.md](snapshots.md)
- [space-snapshot.schema.json](space-snapshot.schema.json)
- [seed-catalog.md](seed-catalog.md)
- [damage-flow-draft.md](damage-flow-draft.md)
- [distributed-mapping.md](distributed-mapping.md)
- [database-audit-2026-11-11.md](database-audit-2026-11-11.md): baseline schema, integrity, query and operations audit with scratch PG16 evidence; formal gate sign-off remains separate.
- [schema-simplification-proposal.md](schema-simplification-proposal.md): computed alternatives for adviser review; consolidations and scope deferrals are not applied.

ADR0039 migrations 023-025 implement the first integrity corrections with unchanged table/column/FK counts. [Native and upgrade evidence](../../db/evidence/2026-11-11-integrity/README.md) is separate from formal gate approval. The dependent application change adopts the configuration lock before planning and before rule row locks; deploy it after 026. ADR0040/migration 026 rejects unsupported rule deletion and identity/scope rewrites before row locking; [review-fix evidence](../../db/evidence/2026-11-11-rule-write-boundary/README.md) accompanies the correction.
- [exports/erd-chen.svg](exports/erd-chen.svg)
- [exports/erd-logical.svg](exports/erd-logical.svg)

Draft ERD/damage names remain until the actual G1 freeze; do not rename them as a substitute for sign-off. Counts and field/FK/catalog consistency are checked by scripts/check_baseline.py.

Implementation: [database commands](../../db/README.md), [ADR0019](../decisions/0019-pg16-foundation.md), [native evidence](../07-testing/evidence/2026-10-13-pg16-foundation/README.md).
