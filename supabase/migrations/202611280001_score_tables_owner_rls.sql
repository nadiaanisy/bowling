-- Allow authenticated league owners to save and review score rows for their own league.
ALTER TABLE public.weekly_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS weekly_scores_league_owner_select ON public.weekly_scores;
CREATE POLICY weekly_scores_league_owner_select ON public.weekly_scores
  FOR SELECT TO authenticated
  USING (public.current_user_owns_league(league_id));

DROP POLICY IF EXISTS weekly_scores_league_owner_insert ON public.weekly_scores;
CREATE POLICY weekly_scores_league_owner_insert ON public.weekly_scores
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_owns_league(league_id)
    AND EXISTS (
      SELECT 1
      FROM public.timetable AS match_row
      WHERE match_row.id = weekly_scores.match_id
        AND match_row.league_id = weekly_scores.league_id
        AND weekly_scores.team_id IN (match_row.team1_id, match_row.team2_id)
    )
    AND public.current_user_owns_team_in_league(team_id, league_id)
    AND (
      player_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.players AS player_row
        WHERE player_row.id = weekly_scores.player_id
          AND player_row.team_id = weekly_scores.team_id
          AND player_row.league_id = weekly_scores.league_id
      )
    )
  );

DROP POLICY IF EXISTS weekly_scores_league_owner_update ON public.weekly_scores;
CREATE POLICY weekly_scores_league_owner_update ON public.weekly_scores
  FOR UPDATE TO authenticated
  USING (public.current_user_owns_league(league_id))
  WITH CHECK (
    public.current_user_owns_league(league_id)
    AND EXISTS (
      SELECT 1
      FROM public.timetable AS match_row
      WHERE match_row.id = weekly_scores.match_id
        AND match_row.league_id = weekly_scores.league_id
        AND weekly_scores.team_id IN (match_row.team1_id, match_row.team2_id)
    )
    AND public.current_user_owns_team_in_league(team_id, league_id)
    AND (
      player_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.players AS player_row
        WHERE player_row.id = weekly_scores.player_id
          AND player_row.team_id = weekly_scores.team_id
          AND player_row.league_id = weekly_scores.league_id
      )
    )
  );

DROP POLICY IF EXISTS weekly_scores_league_owner_delete ON public.weekly_scores;
CREATE POLICY weekly_scores_league_owner_delete ON public.weekly_scores
  FOR DELETE TO authenticated
  USING (public.current_user_owns_league(league_id));

DROP POLICY IF EXISTS game_scores_league_owner_select ON public.game_scores;
CREATE POLICY game_scores_league_owner_select ON public.game_scores
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.weekly_scores AS weekly_score
      WHERE weekly_score.id = game_scores.weekly_score_id
        AND public.current_user_owns_league(weekly_score.league_id)
    )
  );

DROP POLICY IF EXISTS game_scores_league_owner_insert ON public.game_scores;
CREATE POLICY game_scores_league_owner_insert ON public.game_scores
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.weekly_scores AS weekly_score
      WHERE weekly_score.id = game_scores.weekly_score_id
        AND public.current_user_owns_league(weekly_score.league_id)
    )
  );

DROP POLICY IF EXISTS game_scores_league_owner_update ON public.game_scores;
CREATE POLICY game_scores_league_owner_update ON public.game_scores
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.weekly_scores AS weekly_score
      WHERE weekly_score.id = game_scores.weekly_score_id
        AND public.current_user_owns_league(weekly_score.league_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.weekly_scores AS weekly_score
      WHERE weekly_score.id = game_scores.weekly_score_id
        AND public.current_user_owns_league(weekly_score.league_id)
    )
  );

DROP POLICY IF EXISTS game_scores_league_owner_delete ON public.game_scores;
CREATE POLICY game_scores_league_owner_delete ON public.game_scores
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.weekly_scores AS weekly_score
      WHERE weekly_score.id = game_scores.weekly_score_id
        AND public.current_user_owns_league(weekly_score.league_id)
    )
  );
