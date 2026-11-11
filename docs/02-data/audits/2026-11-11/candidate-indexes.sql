-- Scratch benchmark candidates only; not an approved migration.
CREATE INDEX audit_candidate_bill_order ON bill(tenancy_id,issue_date,bill_id);
    CREATE INDEX audit_candidate_actor_order ON audit_log(actor_id,created_at,id);
    CREATE INDEX audit_candidate_live_sessions ON sessions(expires_at,id) WHERE revoked_at IS NULL;
    ANALYZE;
