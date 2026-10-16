-- Migration 006: audit; first publication from reviewed v0.2.
-- Requirements: FR-001..FR-025 as mapped in the live catalog.
-- Reverse headers are for the isolated scratch rehearsal only.
-- DOWN: DROP TABLE audit_log;

BEGIN;
CREATE TABLE audit_log (
  id bigserial NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  actor_type text NOT NULL,
  actor_id text,
  actor_role text,
  session_id uuid,
  action text NOT NULL,
  target_type text,
  target_id text,
  property_id bigint,
  before_row jsonb,
  after_row jsonb,
  ip_hash text,
  meta jsonb NOT NULL DEFAULT '{}'
);

ALTER TABLE audit_log ADD CONSTRAINT pk_audit_log PRIMARY KEY (id);
ALTER TABLE audit_log ADD CONSTRAINT fk_audit_log_property FOREIGN KEY (property_id) REFERENCES property (property_id) ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX uq_audit_domain_idempotency ON audit_log(actor_id, (meta->'idempotency'->>'route'), (meta->'idempotency'->>'key_hash')) WHERE meta ? 'idempotency';
CREATE INDEX ix_audit_log_created_at ON audit_log(created_at);
CREATE INDEX ix_audit_log_target_type_target_id ON audit_log(target_type, target_id);
CREATE INDEX ix_audit_log_actor_type_actor_id ON audit_log(actor_type, actor_id);
CREATE INDEX ix_audit_log_property_id ON audit_log(property_id);
CREATE TRIGGER append_audit BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION lintel_append_only();
GRANT SELECT,INSERT ON audit_log TO lintel_app;
GRANT USAGE,SELECT ON SEQUENCE audit_log_id_seq TO lintel_app;
REVOKE UPDATE,DELETE,TRUNCATE ON audit_log FROM lintel_app;
COMMIT;
