# ADR0016 - Scope Tenant Registration Before Assignment

Status: accepted for internal authoring under CONT-03, 2026-10-13. Independent schema review is pending. This supplements0014; no accepted record is edited.

Context: tenant registration precedes the first tenancy, so a predicate that joins only tenancy cannot authorize or find the new row. FR-008 requires property scope for body IDs and writes as well as reads.

Decision: SR-33 adds the required registration_property_id FK. The registry has an initial scope; permitted linked tenancies may later supply additional scope, while tenant-role access remains self-only. Tenant/person identity stays stable across transfers. Scope is evaluated in the same SQL operation.

Alternatives: a global unscoped registry would violate FR-008; reconstructing authority from a log would make the audit trail a permissions database. The real property FK uses the existing scope anchor without a new table or business limit.

Sources: PRD FR-002/FR-008; BR-AUTH-02/03/05; schema-rulings.md. No migration/database proof is claimed.
