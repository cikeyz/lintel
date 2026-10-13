# ADR0015 - Persist the Individual-charge Recipient

Status: accepted for internal authoring under CONT-03, 2026-10-13. Independent schema review is pending. This supplements0014 without editing its accepted record.

Context: FR-004 requires individual scope to allocate the full charge to exactly one tenancy. The original utility_charge model stores its unit/room but no individual recipient, so the target cannot be reproduced after the request ends.

Decision: SR-32 adds optional tenancy_id with a real FK and scope-conditional CHECK; scoped SQL verifies unit/period/eligibility. Room and unit scope keep their existing guards. Allocation UQ and A6 do not change.

Alternative: keep an ephemeral body field or encode the recipient in free description/rule params. That loses reliable charge-level provenance or conflicts with exactly-one rule matching. The explicit FK supports the existing behavior without a new table or business threshold.

Source: PRD FR-004; BR-UTIL-03; schema-rulings.md SR-32. No migration or database test is claimed.
