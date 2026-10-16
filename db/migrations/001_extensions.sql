-- Migration 001: extensions; first publication from reviewed v0.2.
-- Requirements: FR-001..FR-025 as mapped in the live catalog.
-- Reverse headers are for the isolated scratch rehearsal only.
-- DOWN: DROP EXTENSION btree_gist;

BEGIN;
CREATE EXTENSION btree_gist;
COMMIT;
