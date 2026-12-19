-- Keep the league selection's Last Updated date in sync with all league-owned data.
CREATE OR REPLACE FUNCTION public.touch_league_updated_at_from_child()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  old_league_id bigint;
  new_league_id bigint;
  old_parent_id bigint;
  new_parent_id bigint;
BEGIN
  IF TG_TABLE_NAME = 'game_scores' THEN
    IF TG_OP <> 'INSERT' THEN
      old_parent_id := NULLIF(to_jsonb(OLD)->>'weekly_score_id', '')::bigint;
      SELECT league_id INTO old_league_id FROM public.weekly_scores WHERE id = old_parent_id;
    END IF;
    IF TG_OP <> 'DELETE' THEN
      new_parent_id := NULLIF(to_jsonb(NEW)->>'weekly_score_id', '')::bigint;
      SELECT league_id INTO new_league_id FROM public.weekly_scores WHERE id = new_parent_id;
    END IF;
  ELSE
    IF TG_OP <> 'INSERT' THEN
      old_league_id := NULLIF(to_jsonb(OLD)->>'league_id', '')::bigint;
    END IF;
    IF TG_OP <> 'DELETE' THEN
      new_league_id := NULLIF(to_jsonb(NEW)->>'league_id', '')::bigint;
    END IF;
  END IF;

  UPDATE public.leagues
  SET updated_at = clock_timestamp()
  WHERE id = old_league_id OR id = new_league_id;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_league_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leagues_set_updated_at ON public.leagues;
CREATE TRIGGER leagues_set_updated_at
BEFORE UPDATE ON public.leagues
FOR EACH ROW EXECUTE FUNCTION public.set_league_updated_at();

DO $$
DECLARE
  target_table text;
BEGIN
  FOREACH target_table IN ARRAY ARRAY[
    'blocks', 'teams', 'players', 'team_activity', 'timetable',
    'weekly_scores', 'handicap_settings'
  ] LOOP
    IF to_regclass(format('public.%I', target_table)) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS touch_league_updated_at ON public.%I', target_table);
      EXECUTE format(
        'CREATE TRIGGER touch_league_updated_at AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_league_updated_at_from_child()',
        target_table
      );
    END IF;
  END LOOP;

  IF to_regclass('public.game_scores') IS NOT NULL THEN
    DROP TRIGGER IF EXISTS touch_league_updated_at ON public.game_scores;
    CREATE TRIGGER touch_league_updated_at
    AFTER INSERT OR UPDATE OR DELETE ON public.game_scores
    FOR EACH ROW EXECUTE FUNCTION public.touch_league_updated_at_from_child();
  END IF;
END;
$$;
