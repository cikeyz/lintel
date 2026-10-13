-- Migration 014: permit bill row locking without permitting ledger changes.
-- Requirements: FR-003,FR-005,FR-006; SR-10; INV-IMMUT-001.
-- DOWN: REVOKE UPDATE(bill_id) ON bill FROM lintel_app;
BEGIN;
-- PostgreSQL FOR UPDATE requires UPDATE on at least one column. The app role
-- can lock the key; the statement-level append-only trigger still rejects every
-- attempted bill UPDATE, including a no-op key update. Other columns stay denied.
GRANT UPDATE(bill_id) ON bill TO lintel_app;
COMMIT;
