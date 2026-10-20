-- Migration 020: maintenance task cancel and reopen (ADR0031 D4, D5, D7, D10).
-- Requirements: FR-014; BR-MNT-02; SR-28; UC-07.
-- DOWN: CREATE OR REPLACE FUNCTION lintel_guard_task() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$ BEGIN   IF NEW.schedule_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM maintenance_schedule WHERE schedule_id=NEW.schedule_id AND asset_id=NEW.asset_id) THEN     RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-014 schedule/task asset mismatch';   END IF;   IF NEW.status='done' AND NEW.completed_at IS NULL OR NEW.status='pending' AND NEW.completed_at IS NOT NULL THEN     RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-014 completion state/time mismatch';   END IF;   IF TG_OP='UPDATE' AND OLD.status='done' AND NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-014 completed task is retained'; END IF;   RETURN NEW; END $$;
-- DOWN: ALTER TABLE maintenance_task DROP CONSTRAINT ck_maintenance_task_cancel;
-- DOWN: ALTER TABLE maintenance_task DROP CONSTRAINT ck_maintenance_task_status;
-- DOWN: ALTER TABLE maintenance_task ADD CONSTRAINT ck_maintenance_task_status CHECK (status IN ('pending','done'));
-- DOWN: ALTER TABLE maintenance_task DROP COLUMN cancel_reason, DROP COLUMN cancelled_at;

BEGIN;
-- Both columns are nullable and NULL on every existing row (each is pending
-- or done), so the rows written before this migration stay valid (D10).
ALTER TABLE maintenance_task ADD COLUMN cancelled_at timestamptz;
ALTER TABLE maintenance_task ADD COLUMN cancel_reason text;
ALTER TABLE maintenance_task DROP CONSTRAINT ck_maintenance_task_status;
ALTER TABLE maintenance_task ADD CONSTRAINT ck_maintenance_task_status CHECK (status IN ('pending','done','cancelled'));
-- D5: a cancelled task records when and why; any other task records neither.
-- The reason is non-blank, as for a damage report closed without repair
-- (migration 009 ck_damage_report_resolution, SR-28).
ALTER TABLE maintenance_task ADD CONSTRAINT ck_maintenance_task_cancel CHECK (
  (status <> 'cancelled' AND cancelled_at IS NULL AND cancel_reason IS NULL)
  OR (status = 'cancelled' AND cancelled_at IS NOT NULL AND cancel_reason IS NOT NULL AND length(btrim(cancel_reason)) > 0));

-- D10: the 010 guard with the cancel and reopen transitions. A task's
-- identity (code, schedule, asset, creation time) never changes. A done or a
-- cancelled task may only return to pending with the same due date (the
-- reopen); a status change keeps the due date; only a pending task's due date
-- moves (the edit). retain_tasks still refuses every delete.
CREATE OR REPLACE FUNCTION lintel_guard_task() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
BEGIN
  -- Identity is checked first, so an attempt to move a task to another asset
  -- reads as a retained-identity refusal (55000), not a schedule mismatch.
  IF TG_OP='UPDATE' AND (NEW.task_code IS DISTINCT FROM OLD.task_code OR NEW.schedule_id IS DISTINCT FROM OLD.schedule_id
     OR NEW.asset_id IS DISTINCT FROM OLD.asset_id OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-014 task identity is retained';
  END IF;
  IF NEW.schedule_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM maintenance_schedule WHERE schedule_id=NEW.schedule_id AND asset_id=NEW.asset_id) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-014 schedule/task asset mismatch';
  END IF;
  IF NEW.status='done' AND NEW.completed_at IS NULL OR NEW.status<>'done' AND NEW.completed_at IS NOT NULL THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='FR-014 completion state/time mismatch';
  END IF;
  IF TG_OP='UPDATE' THEN
    IF OLD.status='done' AND NEW IS DISTINCT FROM OLD AND NOT (NEW.status='pending' AND NEW.due_date=OLD.due_date) THEN
      RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-014 completed task is retained';
    END IF;
    IF OLD.status='cancelled' AND NEW IS DISTINCT FROM OLD AND NOT (NEW.status='pending' AND NEW.due_date=OLD.due_date) THEN
      RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-014 cancelled task is retained';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.due_date IS DISTINCT FROM OLD.due_date THEN
      RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='FR-014 a status change keeps the due date';
    END IF;
  END IF;
  RETURN NEW;
END $$;
COMMIT;
