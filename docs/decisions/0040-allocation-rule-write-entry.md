# ADR0040 - Reject unsupported rule writes before row locking

Status: accepted for implementation under CK's 2026-11-11 instruction to resolve review findings and merge the database audit stack when ready. Independent technical review and formal gate acceptance remain separate.

Requirements: FR-004, FR-006, FR-008; UC-02. Supersedes ADR0039 D4 only in its allocation-rule writer privileges. Its configuration lock and application caller order remain binding.

## Problem

The migration 025 row trigger acquires the configuration lock after PostgreSQL locks an existing rule tuple. A direct DELETE or key-changing UPDATE can hold that tuple while waiting for billing's shared configuration lock. Billing then needs a foreign-key key-share lock on the rule when inserting an allocation. Real two-session PG16 regressions reproduce SQLSTATE 40P01 for DELETE, rule_id UPDATE and rule_code UPDATE. The existing guard already rejects every DELETE, but it runs after the configuration trigger and therefore rejects too late to prevent the cycle.

## Decision

Migration 026 revokes table-wide UPDATE, DELETE and TRUNCATE on allocation_rule from PUBLIC and lintel_app. It grants lintel_app UPDATE only on rule_name, method, params, is_active and updated_at, the columns written by the existing rule PATCH. SELECT, INSERT and sequence access stay available for reads and version creation. Unsupported deletion and identity/scope rewrites fail with SQLSTATE 42501 before a tuple lock or the configuration trigger. Existing rule retention, posted-version immutability and HTTP request/response behavior do not change.

Supported non-key UPDATE uses PostgreSQL's tuple mode compatible with the allocation foreign key's key-share lock. Its trigger can wait for billing, then recheck posted consumption and refuse a changed consumed version. Callers that explicitly lock rule rows still acquire the configuration lock first, as PR137 does. An arbitrary caller that manually takes FOR UPDATE before the configuration lock violates the documented protocol; the permission narrowing is not a claim to make every arbitrary lock sequence safe. Migration owners remain privileged and follow the same order for controlled corrections. No end-user role or generic privileged mutator is added.

## Verification and deployment

TC-FR-004-PG16-08/09/10 each hold a real billing configuration lock, attempt one forbidden raw write without a caller lock, and require immediate permission refusal, successful posting, retained rule identity and the expected allocation. The red runs demonstrate actual deadlocks on 001-025. Existing native edit-first/post-first checks and the dependent HTTP race tests remain required, along with clean apply, forward upgrade, reverse/reapply, golden fixtures, schema mirror and application tests. Evidence lives in [the rule-entry package](../../db/evidence/2026-11-11-rule-write-boundary/README.md).

Apply 026 after 025 and before deploying the new caller. Applied migrations 001-025 stay untouched. The DOWN header is only for owned scratch rehearsals. Tables, columns, public contract and feature scope stay the same. Table consolidation and automatic migration version tracking remain separate work.
