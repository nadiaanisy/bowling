alter table public.players
  add column if not exists next_handicap integer not null default 0;
