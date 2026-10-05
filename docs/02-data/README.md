# 02-data - Data

Data design for the single PostgreSQL schema. Planned documents: `erd-draft.md` (one
fused conceptual and logical ERD in dual notation with inventory and trace
annotations), `erd.dbml` (the DBML source of truth feeding both renders),
`exports/` (Phase 1 - planned) (committed SVG renders with tool, command, and date provenance),
`merge-log.md` (Phase 1 - planned) (one row per merged, demoted, renamed, or cut entity with its
justification), `data-dictionary.md` (per-column type, nullability, default,
constraints, key role, description, and example), `normalization.md`
(functional dependencies, candidate keys, the 1NF to 3NF/BCNF walkthrough, and
denormalization reasons with revisit triggers), `constraints-index.md`
(constraint catalog, index plan, foreign-key action policy, and the verification
SQL pack), and `damage-flow-draft.md` (move-in baseline, condition and
damage lifecycle, and the verified charge path inside one schema).
