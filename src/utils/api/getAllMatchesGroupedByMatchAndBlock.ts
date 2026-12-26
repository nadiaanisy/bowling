import {
  MatchesByBlock,
  PlayerRow
} from '../type';
import {
  GameScoreRow,
  MatchData,
  PlayerScoreDetails,
  ScheduleRow,
  TimetableRow,
  WeeklyScoreRow,
} from '../interfaces';
import { table } from '../constants/db';
import { supabase } from '../supabase/supabaseClient';
import { getHelper } from '../supabase/supabaseHelper';

/** Checks whether a team is the system's Blind team. */
const isBlindTeam = (name?: string | null): boolean =>
  name?.trim().toLowerCase() === 'blind';

/** Creates a consistent lookup key for a match. */
const getMatchKey = (matchId: string | number): string => String(matchId);

/* Fetches and groups match data by block, including team scores and completion status. */
export const getAllMatchesGroupedByMatchAndBlock = async (
  leagueId: string | number,
): Promise<MatchesByBlock> => {
  try {
    // 1. Fetch timetable, schedule details, weekly scores and players
    const [
      { data, error },
      { data: rawScheduleDates, error: datesError },
      { data: rawWeeklyScores, error: weeklyScoresError },
      { data: rawPlayers, error: playersError },
    ] = await Promise.all([
      supabase.rpc('get_full_timetable', {
        p_league_id: leagueId,
      }),

      getHelper(
        table.timetable,
        'id, scheduled_date, schedule_type, points_source, recap_points',
      ).eq('league_id', leagueId),

      getHelper(
        table.weeklyScore,
        'id, match_id, player_id, week_number, scratch, hdc, next_handicap, total_hdc, avg, team_id, order_index, games',
      ).eq('league_id', leagueId),

      getHelper(table.players, 'id, name').eq('league_id', leagueId),
    ]);

    if (error) {
      throw new Error(`Error fetching full timetable: ${error.message}`);
    }

    if (datesError) {
      throw new Error(`Error fetching schedule dates: ${datesError.message}`);
    }

    if (weeklyScoresError) {
      throw new Error(
        `Error fetching saved weekly scores: ${weeklyScoresError.message}`,
      );
    }

    if (playersError) {
      throw new Error(
        `Error fetching score player names: ${playersError.message}`,
      );
    }

    if (!data) return {};

    // 2. Normalize fetched data
    const timetableRows = data as TimetableRow[];
    const weeklyScores = (rawWeeklyScores ?? []) as unknown as WeeklyScoreRow[];
    const players = (rawPlayers ?? []) as unknown as PlayerRow[];
    const scheduleRows = (rawScheduleDates ?? []) as unknown as ScheduleRow[];

    // 3. Fetch individual game scores
    const weeklyScoreIds = weeklyScores.map((score) => score.id);

    const { data: rawGameScores, error: gameScoresError } =
      weeklyScoreIds.length
        ? await getHelper(
          table.gameScore,
          'weekly_score_id, game_number, score',
        ).in('weekly_score_id', weeklyScoreIds)
        : { data: [], error: null };

    if (gameScoresError) {
      throw new Error(
        `Error fetching saved game scores: ${gameScoresError.message}`,
      );
    }

    const gameScores = (rawGameScores ?? []) as unknown as GameScoreRow[];

    // 4. Group game scores by weekly score ID
    const gameScoresByWeeklyId = new Map<string, GameScoreRow[]>();

    for (const game of gameScores) {
      const key = String(game.weekly_score_id);
      const existing = gameScoresByWeeklyId.get(key) ?? [];

      existing.push(game);
      gameScoresByWeeklyId.set(key, existing);
    }

    // 5. Create lookup maps
    const playerNames = new Map(
      players.map((player) => [String(player.id), player.name] as const),
    );

    const scheduleDetailsById = new Map(
      scheduleRows.map((row) => [String(row.id), row] as const),
    );

    // 6. Initialize matches grouped by block
    const blocks: Record<string, Record<string, MatchData>> = {};
    const matchById = new Map<string, MatchData>();

    timetableRows.forEach((row) => {
      const blockId = String(row.block_id);
      const matchId = String(row.match_id);

      if (!blocks[blockId]) {
        blocks[blockId] = {};
      }

      if (blocks[blockId][matchId]) return;

      const scheduleDetails = scheduleDetailsById.get(matchId);
      const recapPoints = scheduleDetails?.recap_points;

      const match: MatchData = {
        match_id: Number(row.match_id),
        block_id: String(row.block_id),
        week_number: Number(row.week_number),

        scheduled_date: scheduleDetails?.scheduled_date ?? null,
        schedule_type: scheduleDetails?.schedule_type ?? 'regular',
        points_source: scheduleDetails?.points_source ?? 'system',
        recap_points: recapPoints ?? null,
        scoreState: recapPoints?._scoreState ?? null,

        lane: row.lane == null ? '' : String(row.lane),

        hasScore: false,
        status: 'pending',

        team1: {
          id: Number(row.team1_id),
          name: row.team1_name ?? '',
          totalHdc: 0,
          scoreEntered: isBlindTeam(row.team1_name),
          players: [],
        },

        team2: {
          id: Number(row.team2_id),
          name: row.team2_name ?? '',
          totalHdc: 0,
          scoreEntered: isBlindTeam(row.team2_name),
          players: [],
        },
      };

      blocks[blockId][matchId] = match;
      matchById.set(getMatchKey(row.match_id), match);
    });

    // 7. Apply weekly scores to matches
    weeklyScores
      .slice()
      .sort(
        (left, right) =>
          Number(left.order_index ?? 0) - Number(right.order_index ?? 0),
      )
      .forEach((scoreRow) => {
        const match = matchById.get(getMatchKey(scoreRow.match_id));

        if (!match) return;

        const teamKey =
          String(scoreRow.team_id) === String(match.team1.id)
            ? 'team1'
            : String(scoreRow.team_id) === String(match.team2.id)
              ? 'team2'
              : null;

        if (!teamKey) return;

        const team = match[teamKey];

        team.scoreEntered = true;
        team.totalHdc += Number(scoreRow.total_hdc) || 0;

        if (scoreRow.player_id === null) return;

        // Parse saved game data
        let games: Record<string, unknown> = {};

        try {
          if (typeof scoreRow.games === 'string') {
            const parsed: unknown = JSON.parse(scoreRow.games);

            if (
              parsed &&
              typeof parsed === 'object' &&
              !Array.isArray(parsed)
            ) {
              games = parsed as Record<string, unknown>;
            }
          } else if (
            scoreRow.games &&
            typeof scoreRow.games === 'object' &&
            !Array.isArray(scoreRow.games)
          ) {
            games = scoreRow.games;
          }
        } catch {
          games = {};
        }

        // Merge individual game scores
        for (const game of gameScoresByWeeklyId.get(String(scoreRow.id)) ??
          []) {
          games[`g${game.game_number}`] = game.score;
        }

        const player: PlayerScoreDetails = {
          id: Number(scoreRow.player_id),

          name:
            playerNames.get(String(scoreRow.player_id)) ??
            `Player ${scoreRow.player_id}`,

          ...(games as Pick<PlayerScoreDetails, `g${number}`>),

          scratch: Number(scoreRow.scratch) || 0,
          totalWHdc: Number(scoreRow.total_hdc) || 0,
          hdc: Number(scoreRow.hdc) || 0,

          avg: scoreRow.avg == null ? undefined : Number(scoreRow.avg),
        };

        team.players.push(player);
      });

    // 8. Calculate match score status
    Object.values(blocks).forEach((matches) => {
      Object.values(matches).forEach((match) => {
        const team1HasScore = match.team1.scoreEntered;
        const team2HasScore = match.team2.scoreEntered;

        match.hasScore = team1HasScore && team2HasScore;

        const hasSavedSides = (match.scoreState?.savedSides?.length ?? 0) > 0;

        const hasDraftTeams =
          Object.keys(match.scoreState?.draftTeams ?? {}).length > 0;

        match.status = match.hasScore
          ? 'completed'
          : hasSavedSides || hasDraftTeams
            ? 'draft'
            : 'pending';
      });
    });

    // 9. Return matches grouped by block
    return Object.fromEntries(
      Object.entries(blocks).map(([blockId, matches]) => [
        `block${blockId}`,
        Object.values(matches),
      ]),
    ) as MatchesByBlock;
  } catch (error) {
    console.error('Failed to fetch grouped matches:', error);

    throw error instanceof Error
      ? error
      : new Error('Unexpected error while fetching the timetable.');
  }
};
