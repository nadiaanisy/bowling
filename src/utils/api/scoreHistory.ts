import { table } from '../constants/db';
import { getScoreHandicapFromAverage } from '../../functions/scores';
import { supabase } from '../supabase/supabaseClient';
import {
getHelper,
updateHelper
} from '../supabase/supabaseHelper';

type WeeklyScoreHistoryRow = {
  id: string | number;
  player_id: string | number;
  week_number: string | number;
  created_at: string | null;
  games: Record<string, unknown> | string | null;
};

/** Rebuild player profile stats and saved next-week handicaps from surviving scores. */
export const recalculatePlayerScoreHistory = async (
  leagueId: string | number,
  playerIds: Array<string | number>,
) => {
  const uniquePlayerIds = Array.from(new Set(playerIds.map(String)));
  if (!uniquePlayerIds.length) return;

  const [
    { data: rawWeeklyRows, error: weeklyError },
    { data: rawRules, error: rulesError },
    { data: rawPlayers, error: playersError },
    { data: rawLeague, error: leagueError },
  ] = await Promise.all([
    getHelper(
      table.weeklyScore,
      'id, player_id, week_number, created_at, games',
    )
      .eq('league_id', leagueId)
      .in('player_id', uniquePlayerIds),
    getHelper(table.handicapSettings, 'average, men_handicap, women_handicap')
      .eq('league_id', leagueId)
      .order('average', { ascending: true }),
    getHelper(table.players, 'id, gender')
      .eq('league_id', leagueId)
      .in('id', uniquePlayerIds),
    supabase
      .from(table.leagues)
      .select('setup_config')
      .eq('id', leagueId)
      .maybeSingle(),
  ]);
  if (weeklyError || rulesError || playersError || leagueError)
    throw new Error(
      `Unable to reload player score history: ${(weeklyError ?? rulesError ?? playersError ?? leagueError)?.message}`,
    );

  const weeklyRows = (rawWeeklyRows ??
    []) as unknown as WeeklyScoreHistoryRow[];
  const weeklyIds = weeklyRows.map((row) => row.id);
  const { data: rawGameScores, error: gameScoresError } = weeklyIds.length
    ? await getHelper(
        table.gameScore,
        'weekly_score_id, game_number, score',
      ).in('weekly_score_id', weeklyIds)
    : { data: [], error: null };
  if (gameScoresError)
    throw new Error(
      `Unable to reload saved game scores: ${gameScoresError.message}`,
    );

  const gameValuesByWeeklyId = new Map<string, Map<number, number>>();
  for (const row of weeklyRows) {
    const games = new Map<number, number>();
    try {
      const savedGames =
        typeof row.games === 'string'
          ? (JSON.parse(row.games) as Record<string, unknown>)
          : (row.games ?? {});
      Object.entries(savedGames).forEach(([key, value]) => {
        if (
          /^g\d+$/.test(key) &&
          value != null &&
          Number.isFinite(Number(value))
        )
          games.set(Number(key.slice(1)), Number(value));
      });
    } catch {
      // Normalized game_scores below can still restore scores for legacy rows.
    }
    gameValuesByWeeklyId.set(String(row.id), games);
  }
  for (const game of (rawGameScores ?? []) as Array<{
    weekly_score_id: string | number;
    game_number: number;
    score: number;
  }>) {
    const games = gameValuesByWeeklyId.get(String(game.weekly_score_id));
    games?.set(Number(game.game_number), Number(game.score) || 0);
  }

  const rules = (rawRules ?? []) as unknown as Array<{
    average: number;
    men_handicap: number;
    women_handicap: number | null;
  }>;
  const playerInfo = new Map(
    (
      (rawPlayers ?? []) as unknown as Array<{
        id: string | number;
        gender: string | null;
      }>
    ).map((player) => [String(player.id), player]),
  );
  const setup = (rawLeague?.setup_config ?? {}) as Record<string, unknown>;

  for (const playerId of uniquePlayerIds) {
    const playerRows = weeklyRows
      .filter((row) => String(row.player_id) === playerId)
      .sort(
        (left, right) =>
          Number(left.week_number) - Number(right.week_number) ||
          String(left.created_at ?? '').localeCompare(
            String(right.created_at ?? ''),
          ),
      );
    let cumulativePins = 0;
    let cumulativeGames = 0;
    let latestAverage = 0;
    let latestNextHandicap = 0;

    for (let start = 0; start < playerRows.length;) {
      const week = Number(playerRows[start].week_number);
      let end = start + 1;
      while (
        end < playerRows.length &&
        Number(playerRows[end].week_number) === week
      )
        end += 1;
      const weekRows = playerRows.slice(start, end);
      for (const row of weekRows) {
        const games = Array.from(
          gameValuesByWeeklyId.get(String(row.id))?.values() ?? [],
        );
        cumulativePins += games.reduce((sum, score) => sum + score, 0);
        cumulativeGames += games.length;
      }
      if (cumulativeGames > 0) {
        latestAverage = Number((cumulativePins / cumulativeGames).toFixed(2));
        latestNextHandicap = getScoreHandicapFromAverage(
          latestAverage,
          playerInfo.get(playerId)?.gender,
          rules,
          setup,
        );
        const { error } = await updateHelper(table.weeklyScore, {
          avg: latestAverage,
          next_handicap: latestNextHandicap,
        }).in(
          'id',
          weekRows.map((row) => row.id),
        );
        if (error)
          throw new Error(
            `Unable to update next-week handicap: ${error.message}`,
          );
      }
      start = end;
    }

    const { error: profileError } = await updateHelper(table.players, {
      average: Math.round(latestAverage),
      games: cumulativeGames,
      next_handicap: latestNextHandicap,
      updated_at: new Date().toISOString(),
    })
      .eq('id', playerId)
      .eq('league_id', leagueId);
    if (profileError)
      throw new Error(`Unable to update player stats: ${profileError.message}`);
  }
};
