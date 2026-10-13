# ADR0018 - Author the Fused HTTP Contract

Status: accepted for internal authoring under CONT-03, 2026-10-13. Dedicated contract publication/review and G2 freeze remain pending. This is the first wire version1.0.0, not a deployed API.

Context: C03 preserves50 source pairs but care endpoints/field lists and several configuration/security paths are absent. Existing FRs require those interfaces before feature code can be reviewed against a contract.

Decision: retain those50 pairs and author the complete106-pair internal inventory with matching strict Zod/JSON schemas. Use session cookie/Origin/CSRF, RFC9457 with rule on422, offset pagination, public codes and integer-centavo PHP. Domain replay persists minimal safe result facts; credential flows use auth lifecycle. Private optional photo objects use scoped opaque refs with no arbitrary URL fetch. JSON shape, scope, state and SQL proofs are distinct gates.

Alternatives: freeze only the Ledger50 and let feature writers invent care fields, or recreate the peer transport. Both violate the fused requirements/contract-first workflow. CSV/audit export and peer/stub/reconcile surfaces are explicitly deferred; no new product capability or arbitrary business threshold is introduced.

Consequences: the interface is reviewable and reproducible before routes exist. The generator is an intentional authoring tool; checker never rewrites frozen authority. Required independent/module reviews and real PostgreSQL/Hono execution cannot be simulated by contract tests.

Sources: current PRD/RTM, C03 sections2/4, schema-rulings.md SR-01..SR-34 and wire-rules.md. Actor/capability and serialized fields are documented before implementation.
