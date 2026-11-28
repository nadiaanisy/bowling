alter table public.timetable
  add column if not exists points_source text not null default 'system',
  add column if not exists recap_points jsonb;

alter table public.timetable
  add constraint timetable_points_source_check
  check (points_source in ('system', 'recap'));
