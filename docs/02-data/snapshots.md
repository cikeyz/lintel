# Lintel Stored Snapshots

Date: 2026-10-13. Status: authored; no database execution claimed.

[space-snapshot.schema.json](space-snapshot.schema.json) defines the exact server-authored occupancy_history.space_snapshot. Every event retains property/unit identity; room/bed legs are nullable according to its grain. IDs are decimal strings inside JSON to preserve BIGINT precision. Validate hierarchy in scoped SQL; restrict/clear on vacant space may have NULL tenancy_id but never missing space context. Public history maps IDs to the stored public-code fields and omits private IDs.

A restricted snapshot has a nonempty reason and timestamp; a clear snapshot has both NULL. The caller cannot supply this history JSON. Transfers append snapshots for both source and target; a failed transfer appends neither. Later renaming does not rewrite the historical snapshot.

Utility allocation snapshots retain occupant_count, day weights or fixed parameters together with the immutable selected rule version. Updating an active rule after a posted allocation is not permitted; create a new rule version, preserving the old rule_code/row and the allocation_rule_id link.

Audit meta.idempotency stores route, key_hash, request_digest and minimal non-PII result with the authenticated actor_id. SHA256 fingerprints are not password/token hashes; auth/session/password flows do not use this store. A partial unique index arbitrates keys; audit and domain writes share the same transaction. Other metadata is redacted. No raw password, cookie, full request/response body or private path is retained.

Sources: SR-07, SR-10, SR-20, SR-27; FR-006, FR-008, FR-024; INV-HIST-002 and INV-ALLOC-002.
