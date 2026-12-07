-- Store the user's explicit Open/Graded classification independently of average.
-- Existing rows remain NULL so the app can keep using the legacy setup threshold
-- until an administrator assigns a category in Players Management.
ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS bowler_category text;

ALTER TABLE public.players
  DROP CONSTRAINT IF EXISTS players_bowler_category_check;

ALTER TABLE public.players
  ADD CONSTRAINT players_bowler_category_check
  CHECK (bowler_category IS NULL OR bowler_category IN ('graded', 'open'));
