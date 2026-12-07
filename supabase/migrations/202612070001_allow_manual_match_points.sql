ALTER TABLE public.timetable
  DROP CONSTRAINT IF EXISTS timetable_points_source_check;

ALTER TABLE public.timetable
  ADD CONSTRAINT timetable_points_source_check
  CHECK (points_source IN ('system', 'recap', 'manual'));
