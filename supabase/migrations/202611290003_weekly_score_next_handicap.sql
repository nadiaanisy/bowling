alter table public.weekly_scores
  add column if not exists next_handicap integer;

comment on column public.weekly_scores.next_handicap is
  'Handicap calculated after this week''s scores and used for the player in the next week. hdc remains the handicap used for this week.';
