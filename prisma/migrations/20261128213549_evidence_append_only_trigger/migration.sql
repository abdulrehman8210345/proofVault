-- evidence_events is an append-only log. Nobody may change or remove past events,
-- so any tampering shows up when the hash chain is verified.
--
-- Single exception: account deletion may DELETE rows, but only inside a transaction
-- that first runs:  SET LOCAL app.allow_evidence_delete = 'on';
CREATE OR REPLACE FUNCTION prevent_evidence_event_mutation()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND current_setting('app.allow_evidence_delete', true) = 'on' THEN
    RETURN OLD;
  END IF;

  RAISE EXCEPTION 'evidence_events is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$ LANGUAGE plpgsql;

-- Blocks UPDATE and DELETE of individual rows.
CREATE TRIGGER evidence_events_append_only
BEFORE UPDATE OR DELETE ON "evidence_events"
FOR EACH ROW
EXECUTE FUNCTION prevent_evidence_event_mutation();

-- TRUNCATE skips row-level triggers, so it needs its own statement-level trigger.
CREATE TRIGGER evidence_events_no_truncate
BEFORE TRUNCATE ON "evidence_events"
FOR EACH STATEMENT
EXECUTE FUNCTION prevent_evidence_event_mutation();
