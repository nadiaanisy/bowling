-- created_at is metadata, not a row identifier. Bulk inserts legitimately
-- share the same transaction timestamp, so it must not be unique.
ALTER TABLE public.timetable
  DROP CONSTRAINT IF EXISTS timetable_created_at_key;
