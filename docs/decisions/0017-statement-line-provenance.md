# ADR0017 - Enforce Canonical Statement-line Provenance

Status: accepted for internal authoring under CONT-03, 2026-10-13. Independent schema review is pending. This supplements0014 without editing its record.

Decision: SR-34 enforces the already-selected verified-charge-only damage path and no duplicated regular money. Utility types exclude damage, damage-kind lines require the canonical verified_charge FK, and each utility allocation links at most one bill item. Ordinary non-utility NULL allocation links remain allowed. No monetary positivity, classification or audit guard is weakened.

Alternative: rely solely on a route allowlist while leaving bypasses in the planned row constraints. The stronger schema matches FR-005/FR-018/FR-021 and supports the required direct-SQL proof. It adds no business stage, fee or table. G2 must apply and probe these constraints on real PG16.
