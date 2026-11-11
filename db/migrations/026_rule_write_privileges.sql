-- ADR0040; FR-004/006/008. Reject forbidden rule writes before tuple locking.
-- DOWN: REVOKE UPDATE(rule_name,method,params,is_active,updated_at) ON allocation_rule FROM lintel_app;
-- DOWN: GRANT UPDATE,DELETE ON allocation_rule TO lintel_app;

BEGIN;
-- A row BEFORE trigger cannot fix a DELETE/key UPDATE's prior tuple lock.
-- Keep the app's update surface at the existing PATCH fields plus its timestamp.
REVOKE UPDATE,DELETE,TRUNCATE ON allocation_rule FROM PUBLIC,lintel_app;
GRANT UPDATE(rule_name,method,params,is_active,updated_at) ON allocation_rule TO lintel_app;
COMMIT;
