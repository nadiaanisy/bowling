import { MatchesByBlock } from '../type';
import {
  DashboardData,
  HandicapSetting,
  League,
  MatchData,
  PlayerScoreDetails,
  User,
  LeagueTeamWithMembers,
  LeagueBlock,
  LeagueTeam,
  LeagueSummary,
  HandicapChangeHistory,
} from '../interfaces';
import {
  sql_query,
  table
} from '../constants/db';
import { getScoreHandicapFromAverage } from '../../functions/scores';
import { catchError } from '../../functions/toasts';
import { supabase } from '../supabase/supabaseClient';
import { getHelper } from '../supabase/supabaseHelper';
import { errorToastStyle } from '../../functions/toast-styles';
import { toast } from 'sonner';

/* Authenticates the user and returns their data if successful. */
export const loginUser = async (
  username: string,
  password: string,
): Promise<User | null> => {
  try {
    const { data, error } = await supabase.functions.invoke(
      'login-with-username',
      {
        body: {
          username: username.trim(),
          password,
        },
      },
    );

    if (
      error ||
      !data?.session?.access_token ||
      !data?.session?.refresh_token
    ) {
      console.error('Supabase login failed:', error?.message ?? data?.error);
      return null;
    }

    const { data: sessionData, error: sessionError } =
      await supabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });

    if (sessionError || !sessionData.user) {
      console.error(
        'Could not establish Supabase session:',
        sessionError?.message,
      );
      return null;
    }

    const { data: profile, error: profileError } = await supabase
      .from('user')
      .select('*')
      .eq('auth_user_id', sessionData.user.id)
      .single();

    if (profileError || !profile) {
      console.error(
        'Could not load Bowling Project profile:',
        profileError?.message,
      );
      await supabase.auth.signOut();
      return null;
    }

    return profile as unknown as User;
  } catch (err) {
    catchError('Login failed: ', err);
    return null;
  }
};

/* Fetches leagues associated with the specified user. */
export const getLeaguesByUser = async (
  userId: string | number,
): Promise<League[]> => {
  const { data, error } = await getHelper(table.leagues, sql_query.all)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as League[];
};

/* Checks whether a league has any blocks. */
export const checkIfLeagueHasBlocks = async (
  leagueId: string | number,
): Promise<boolean> => {
  const { data, error } = await getHelper(table.blocks, 'id')
    .eq('league_id', leagueId)
    .limit(1);

  if (error) {
    throw new Error(`Error checking league blocks: ${error.message}`);
  }

  return (data?.length ?? 0) > 0;
};

/* Fetches the total number of teams in a league. */
export const getTeamCountByLeague = async (
  leagueId: string | number,
): Promise<number> => {
  const { count, error } = await getHelper(table.teams, 'id', {
    count: 'exact',
    head: true,
  }).eq('league_id', leagueId);

  if (error) {
    throw new Error(`Error fetching team count: ${error.message}`);
  }

  return count ?? 0;
};

/** Fetches the total number of blocks in a league. */
export const getBlockCountByLeague = async (
  leagueId: string | number | null,
): Promise<number> => {
  if (leagueId === null) {
    throw new Error('No league is selected.');
  }

  const { count, error } = await getHelper(table.blocks, sql_query.all, {
    count: 'exact',
    head: true,
  }).eq('league_id', leagueId);

  if (error) {
    throw new Error(`Error fetching block count: ${error.message}`);
  }

  return count ?? 0;
};

/** Fetches and summarizes dashboard statistics for a league. */
export const getDashboardDataByLeagueId = async (
  leagueId: string | number | null,
): Promise<DashboardData | null> => {
  if (leagueId === null) {
    throw new Error('No league is selected.');
  }

  try {
    // 1. Fetch teams
    const { data: teams, error: teamsError } = await getHelper(
      table.teams,
      sql_query.all,
    ).eq('league_id', leagueId);

    if (teamsError) {
      throw new Error(`Error fetching teams: ${teamsError.message}`);
    }

    const totalTeams = ((teams ?? []) as { name?: string | null }[]).filter(
      (team) => team.name?.toLowerCase() !== 'blind',
    ).length;

    // 2. Fetch active players count
    const { count: playerCount, error: playersError } = await getHelper(
      table.players,
      sql_query.all,
      {
        count: 'exact',
        head: true,
      },
    )
      .eq('league_id', leagueId)
      .eq('status', 'active');

    if (playersError) {
      throw new Error(`Error fetching players: ${playersError.message}`);
    }

    // 3. Fetch block count
    const {
      data: leagueBlocks,
      count: blockCount,
      error: blocksError,
    } = await getHelper(table.blocks, 'id, number', { count: 'exact' })
      .eq('league_id', leagueId)
      .order('number', { ascending: true });

    if (blocksError) {
      throw new Error(`Error fetching blocks: ${blocksError.message}`);
    }

    const blockNumberById = new Map(
      (leagueBlocks ?? []).map((block: any) => [
        String(block.id),
        Number(block.number),
      ]),
    );

    // 4. Fetch all matches grouped by match and block
    const allMatches = await getAllMatchesGroupedByMatchAndBlock(leagueId);

    // 5. Initialize counters
    const blockStats: Record<
      string,
      { completed: number; pending: number; total: number }
    > = {};

    const matchesPerWeek: Record<string, number> = {};

    // 6. Calculate match statistics for each block
    Object.entries(allMatches).forEach(([blockKey, matches], index) => {
      const stats = {
        completed: 0,
        pending: 0,
        total: 0,
      };

      matches.forEach((match) => {
        // Exclude matches where either team is "blind"
        const team1 = match.team1.name?.toLowerCase() ?? '';
        const team2 = match.team2.name?.toLowerCase() ?? '';

        if (team1 === 'blind' || team2 === 'blind') {
          return;
        }

        stats.total++;

        if (match.status === 'completed') {
          stats.completed++;
        } else {
          stats.pending++;
        }

        // Count matches per week
        const week = match.week_number ?? 'unknown';
        const blockWeek = String(blockKey) + '-week-' + String(week);
        matchesPerWeek[blockWeek] = (matchesPerWeek[blockWeek] ?? 0) + 1;
      });

      const blockId = blockKey.slice('block'.length);
      const blockNumber = blockNumberById.get(blockId) ?? index + 1;
      blockStats[String(blockNumber)] = stats;
    });

    // 7. Calculate average matches per week
    const totalMatches = Object.values(matchesPerWeek).reduce(
      (sum, value) => sum + value,
      0,
    );

    const totalWeeks = Object.keys(matchesPerWeek).length;

    const averageMatchesPerWeek =
      totalWeeks > 0 ? Math.round(totalMatches / totalWeeks) : 0;

    const completedMatches = Object.values(blockStats).reduce(
      (sum, block) => sum + block.completed,
      0,
    );

    const scheduledMatches = Object.values(blockStats).reduce(
      (sum, block) => sum + block.total,
      0,
    );

    const completionPercentage =
      scheduledMatches > 0
        ? Math.round((completedMatches / scheduledMatches) * 100)
        : 0;

    const upcomingMatches = Object.values(allMatches)
      .flat()
      .filter(
        (match) =>
          match.status !== 'completed' &&
          match.team1.name?.toLowerCase() !== 'blind' &&
          match.team2.name?.toLowerCase() !== 'blind',
      )
      .map((match) => ({
        match_id: match.match_id,
        block_number: blockNumberById.get(String(match.block_id)) ?? 1,
        week_number: match.week_number,
        lane: match.lane,
        team1_name: match.team1.name || 'Team 1',
        team2_name: match.team2.name || 'Team 2',
      }))
      .sort(
        (a, b) =>
          a.block_number - b.block_number ||
          a.week_number - b.week_number ||
          Number.parseInt(a.lane, 10) - Number.parseInt(b.lane, 10),
      );

    // 8. Return dashboard summary
    return {
      total_blocks: blockCount ?? 0,
      total_teams: totalTeams,
      total_players: playerCount ?? 0,
      blocks: blockStats,
      average_matches_per_week: averageMatchesPerWeek,
      completion_percentage: completionPercentage,
      completed_matches: completedMatches,
      scheduled_matches: scheduledMatches,
      upcoming_matches: upcomingMatches,
    };
  } catch (error) {
    // Preserve the original error so the Dashboard can display it
    throw error instanceof Error
      ? error
      : new Error('Unable to load dashboard data.');
  }
};

/* Fetches and groups match data by block, including team scores and completion status. */
export const getAllMatchesGroupedByMatchAndBlock = async (
  leagueId: string | number,
): Promise<MatchesByBlock> => {
  try {
    const [
      { data, error },
      { data: rawScheduleDates, error: datesError },
      { data: rawWeeklyScores, error: weeklyScoresError },
      { data: rawPlayers, error: playersError },
    ] = await Promise.all([
      supabase.rpc('get_full_timetable', { p_league_id: leagueId }),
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

    if (error)
      throw new Error(`Error fetching full timetable: ${error.message}`);
    if (datesError)
      throw new Error(`Error fetching schedule dates: ${datesError.message}`);
    if (weeklyScoresError)
      throw new Error(
        `Error fetching saved weekly scores: ${weeklyScoresError.message}`,
      );
    if (playersError)
      throw new Error(
        `Error fetching score player names: ${playersError.message}`,
      );
    if (!data) {
      return {};
    }

    const weeklyScores = (rawWeeklyScores ?? []) as unknown as Array<{
      id: string | number;
      match_id: string | number;
      player_id: string | number | null;
      week_number: string | number;
      scratch: number | null;
      hdc: number | null;
      next_handicap: number | null;
      total_hdc: number | null;
      avg: number | null;
      team_id: string | number;
      order_index: number | null;
      games: Record<string, unknown> | string | null;
    }>;
    const weeklyScoreIds = weeklyScores.map((score) => score.id);
    const { data: rawGameScores, error: gameScoresError } =
      weeklyScoreIds.length
        ? await getHelper(
          table.gameScore,
          'weekly_score_id, game_number, score',
        ).in('weekly_score_id', weeklyScoreIds)
        : { data: [], error: null };
    if (gameScoresError)
      throw new Error(
        `Error fetching saved game scores: ${gameScoresError.message}`,
      );
    const gameScoresByWeeklyId = new Map<
      string,
      Array<{ game_number: number; score: number }>
    >();
    for (const game of (rawGameScores ?? []) as unknown as Array<{
      weekly_score_id: string | number;
      game_number: number;
      score: number;
    }>) {
      const key = String(game.weekly_score_id);
      gameScoresByWeeklyId.set(key, [
        ...(gameScoresByWeeklyId.get(key) ?? []),
        game,
      ]);
    }
    const playerNames = new Map(
      (
        (rawPlayers ?? []) as unknown as Array<{
          id: string | number;
          name: string;
        }>
      ).map((player) => [String(player.id), player.name] as const),
    );

    const scheduleDetailsById = new Map(
      (
        (rawScheduleDates ?? []) as unknown as Array<{
          id: string | number;
          scheduled_date: string | null;
          schedule_type: 'regular' | 'pre_bowl' | 'post_bowl';
          points_source: 'system' | 'recap' | 'manual';
          recap_points: Record<string, any> | null;
        }>
      ).map((row) => [String(row.id), row] as const),
    );

    const blocks: Record<string, Record<number, MatchData>> = {};

    data.forEach((row: any) => {
      const blockId = row.block_id;
      const matchId = row.match_id;

      if (!blocks[blockId]) blocks[blockId] = {};

      // ✅ Initialize match if not exists
      if (!blocks[blockId][matchId]) {
        blocks[blockId][matchId] = {
          match_id: matchId,
          block_id: blockId,
          week_number: row.week_number,
          scheduled_date:
            scheduleDetailsById.get(String(matchId))?.scheduled_date ?? null,
          schedule_type:
            scheduleDetailsById.get(String(matchId))?.schedule_type ??
            'regular',
          points_source:
            scheduleDetailsById.get(String(matchId))?.points_source ?? 'system',
          recap_points:
            scheduleDetailsById.get(String(matchId))?.recap_points ?? null,
          scoreState:
            scheduleDetailsById.get(String(matchId))?.recap_points
              ?._scoreState ?? null,
          lane: row.lane,
          hasScore: false,
          status: 'pending',
          team1: {
            id: row.team1_id,
            name: row.team1_name,
            totalHdc: 0,
            scoreEntered: row.team1_name?.toLowerCase() === 'blind',
            players: [],
          },
          team2: {
            id: row.team2_id,
            name: row.team2_name,
            totalHdc: 0,
            scoreEntered: row.team2_name?.toLowerCase() === 'blind',
            players: [],
          },
        };
      }
    });

    // Scores live in weekly_scores + game_scores, not in the timetable RPC result.
    weeklyScores
      .slice()
      .sort(
        (left, right) =>
          Number(left.order_index ?? 0) - Number(right.order_index ?? 0),
      )
      .forEach((scoreRow) => {
        const match = Object.values(blocks)
          .flatMap((matches) => Object.values(matches))
          .find(
            (candidate) =>
              String(candidate.match_id) === String(scoreRow.match_id),
          );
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

        let games: Record<string, unknown> = {};
        try {
          games =
            typeof scoreRow.games === 'string'
              ? (JSON.parse(scoreRow.games) as Record<string, unknown>)
              : (scoreRow.games ?? {});
        } catch {
          games = {};
        }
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

    // ✅ Update hasScore for each match
    Object.values(blocks).forEach((matches) => {
      Object.values(matches).forEach((match) => {
        const t1 = match.team1.scoreEntered;
        const t2 = match.team2.scoreEntered;
        match.hasScore = t1 && t2;
        match.status = match.hasScore
          ? 'completed'
          : match.scoreState?.savedSides?.length ||
              Object.keys(match.scoreState?.draftTeams ?? {}).length
            ? 'draft'
            : 'pending';
      });
    });

    return Object.fromEntries(
      Object.entries(blocks).map(([blockId, matches]) => [
        `block${blockId}`,
        Object.values(matches),
      ]),
    );
  } catch (err) {
    throw err instanceof Error
      ? err
      : new Error('Unexpected error while fetching the timetable.');
  }
};

/* Returns only one block and week, with roster members available for score entry. */
export const getAllMatchesDataByWeekAndBlock = async (
  week: string | number,
  blockId: string | number,
  leagueId: string | number,
): Promise<MatchData[]> => {
  const [matchesByBlock, teams] = await Promise.all([
    getAllMatchesGroupedByMatchAndBlock(leagueId),
    getTeamsWithMembersByLeague(leagueId),
  ]);
  const membersByTeam = new Map(
    teams.map((team) => [String(team.id), team.members ?? []] as const),
  );
  const visibleMatches = (matchesByBlock[`block${blockId}`] ?? []).filter(
    (match) => Number(match.week_number) === Number(week),
  );
  const rosterPlayers = visibleMatches
    .flatMap((match) => [match.team1, match.team2])
    .flatMap((team) => membersByTeam.get(String(team.id)) ?? []);
  const playerIds = Array.from(
    new Set(rosterPlayers.map((player) => String(player.id))),
  );
  let historyByPlayer = new Map<
    string,
    { previousHdc: number | null; scratch: number; games: number }
  >();
  if (playerIds.length) {
    const { data: weeklyData, error: weeklyError } = await getHelper(
      table.weeklyScore,
      'id, player_id, match_id, week_number, hdc, next_handicap, scratch, created_at',
    )
      .eq('league_id', leagueId)
      .in('player_id', playerIds)
      .order('created_at', { ascending: false });
    if (weeklyError)
      throw new Error(
        `Unable to load previous player handicaps: ${weeklyError.message}`,
      );
    const weeklyRows = (weeklyData ?? []) as unknown as Array<{
      id: string | number;
      player_id: string | number;
      match_id: string | number;
      week_number: string | number;
      hdc: number | null;
      next_handicap: number | null;
      scratch: number | null;
      created_at: string;
    }>;
    const [
      { data: handicapRules, error: handicapRulesError },
      { data: leagueRules, error: leagueRulesError },
    ] = await Promise.all([
      getHelper(table.handicapSettings, 'average, men_handicap, women_handicap')
        .eq('league_id', leagueId)
        .order('average', { ascending: true }),
      supabase
        .from(table.leagues)
        .select('setup_config')
        .eq('id', leagueId)
        .maybeSingle(),
    ]);
    if (handicapRulesError || leagueRulesError)
      throw new Error(
        `Unable to load handicap rules: ${(handicapRulesError ?? leagueRulesError)?.message}`,
      );
    const setupConfig = (leagueRules?.setup_config ?? {}) as Record<
      string,
      unknown
    >;
    const weeklyIds = weeklyRows.map((row) => row.id);
    const gamesByWeeklyId = new Map<string, number[]>();
    if (weeklyIds.length) {
      const { data: gameData, error: gameError } = await getHelper(
        table.gameScore,
        'weekly_score_id, score',
      ).in('weekly_score_id', weeklyIds);
      if (gameError)
        throw new Error(
          `Unable to load previous player games: ${gameError.message}`,
        );
      for (const game of (gameData ?? []) as unknown as Array<{
        weekly_score_id: string | number;
        score: number;
      }>) {
        const key = String(game.weekly_score_id);
        gamesByWeeklyId.set(key, [
          ...(gamesByWeeklyId.get(key) ?? []),
          Number(game.score) || 0,
        ]);
      }
    }
    historyByPlayer = new Map(
      playerIds.map((playerId) => {
        const playerRows = weeklyRows.filter(
          (row) => String(row.player_id) === playerId,
        );
        const previous = playerRows
          .filter((row) => Number(row.week_number) < Number(week))
          .sort(
            (left, right) =>
              Number(right.week_number) - Number(left.week_number) ||
              new Date(right.created_at).getTime() -
                new Date(left.created_at).getTime(),
          )[0];
        const priorRows = playerRows.filter(
          (row) => Number(row.week_number) < Number(week),
        );
        const priorGames = priorRows.flatMap(
          (row) => gamesByWeeklyId.get(String(row.id)) ?? [],
        );
        const priorAverage = priorGames.length
          ? Math.round(
            priorGames.reduce((sum, score) => sum + score, 0) /
                priorGames.length,
          )
          : 0;
        const playerGender = rosterPlayers.find(
          (player) => String(player.id) === playerId,
        )?.gender;
        const calculatedNextHandicap = getScoreHandicapFromAverage(
          priorAverage,
          playerGender,
          (handicapRules ?? []) as unknown as HandicapSetting[],
          setupConfig,
        );
        return [
          playerId,
          {
            previousHdc:
              previous == null
                ? null
                : previous.next_handicap != null
                  ? Number(previous.next_handicap)
                  : calculatedNextHandicap,
            scratch: priorGames.reduce((sum, score) => sum + score, 0),
            games: priorGames.length,
          },
        ];
      }),
    );
  }
  return visibleMatches.map((match) => {
    const withRoster = (team: MatchData['team1']) => {
      const roster = membersByTeam.get(String(team.id)) ?? [];
      const sourcePlayers =
        team.players.length > 0
          ? team.players
          : roster.map((member) => ({
            id: Number(member.id),
            name: member.name,
            avg: member.average ?? undefined,
            hdc: undefined,
            gender: member.gender ?? null,
          }));
      const decoratePlayer = (player: any) => {
        const member = roster.find(
          (entry) => String(entry.id) === String(player.id),
        );
        const history = historyByPlayer.get(String(player.id));
        return {
          ...player,
          gender: player.gender ?? member?.gender ?? null,
          // Per-week score history is authoritative for the handicap used next.
          previousHdc: history?.previousHdc ?? null,
          historyScratch:
            (history?.games ?? 0) > 0
              ? history!.scratch
              : (Number(member?.average) || 0) * (Number(member?.games) || 0),
          historyGames:
            (history?.games ?? 0) > 0
              ? history!.games
              : Number(member?.games) || 0,
        };
      };
      return {
        ...team,
        players: sourcePlayers.map(decoratePlayer),
        rosterPlayers: roster.map((player: any) =>
          decoratePlayer({
            id: player.id,
            name: player.name,
            avg: player.average,
            average: player.average,
            games: player.games,
            gender: player.gender,
            status: player.status,
            type: player.type,
          }),
        ),
      };
    };
    return {
      ...match,
      team1: withRoster(match.team1),
      team2: withRoster(match.team2),
    };
  });
};

/* Returns the distinct scheduled weeks for a block. */
export const getWeeksByBlocks = async (
  blockId: string | number,
  leagueId: string | number,
): Promise<number[]> => {
  const { data, error } = await getHelper(table.timetable, 'week_number')
    .eq('league_id', leagueId)
    .eq('block_id', blockId)
    .order('week_number', { ascending: true });
  if (error)
    throw new Error(`Unable to load scheduled weeks: ${error.message}`);
  const rows = (data ?? []) as unknown as Array<{ week_number: number }>;
  return Array.from(new Set(rows.map((row) => Number(row.week_number)))).filter(
    (week) => Number.isSafeInteger(week) && week > 0,
  );
};

/* Fetches handicap settings for a league, sorted by average in ascending order. */
export const getHandicapSettings = async (
  leagueId: string | number,
): Promise<HandicapSetting[]> => {
  try {
    const { data, error } = await getHelper(
      table.handicapSettings,
      'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
    )
      .eq('league_id', leagueId)
      .order('average', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as unknown as HandicapSetting[];
  } catch (err) {
    throw err instanceof Error
      ? err
      : new Error('Unable to load handicap settings.');
  }
};

/** Fetches recent handicap rule and league-configuration changes for an owned league. */
export const getHandicapChangeHistory = async (
  leagueId: string | number,
  limit = 50,
): Promise<HandicapChangeHistory[]> => {
  const { data, error } = await supabase
    .from('handicap_change_history')
    .select(
      'id, league_id, entity_type, entity_id, action, before_values, after_values, actor_id, changed_at',
    )
    .eq('league_id', leagueId)
    .order('changed_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Error fetching handicap change history: ${error.message}`);
  }

  return (data ?? []) as unknown as HandicapChangeHistory[];
};

/* Fetches active teams and their active members for a league. */
export const getTeamsWithMembersByLeague = async (
  leagueId: string | number | null,
): Promise<LeagueTeamWithMembers[]> => {
  if (leagueId === null) return [];

  try {
    const { data, error } = await getHelper(
      table.teams,
      'id, name, league_id, notes, created_at, updated_at, members:players!players_team_id_fkey(id, name, team_id, league_id, type, status, average, games, next_handicap, gender, bowler_category, notes, position, created_at, updated_at, archived_at)',
    )
      .eq('league_id', leagueId)
      .is('archived_at', null)
      .is('members.archived_at', null)
      .order('name', { ascending: true });

    if (error) throw new Error(error.message);

    return ((data || []) as unknown as LeagueTeamWithMembers[]).filter(
      (team) => team.name.trim().toLocaleLowerCase() !== 'blind',
    );
  } catch (err) {
    throw err instanceof Error
      ? err
      : new Error('Unexpected error while fetching teams and members.');
  }
};

/* Fetches all blocks for a league, sorted by block number. */
export const getBlocksByLeague = async (
  leagueId: string | number | null,
): Promise<LeagueBlock[]> => {
  if (leagueId === null) return [];

  try {
    const { data, error } = await getHelper(
      table.blocks,
      'id, number, league_id',
    )
      .eq('league_id', leagueId)
      .order('number', { ascending: true });

    if (error) {
      toast.error('Error fetching blocks: ' + error.message, errorToastStyle);
      return [];
    }

    return (data || []) as unknown as LeagueBlock[];
  } catch (err) {
    catchError('Error fetching blocks: ', err);
    return [];
  }
};

/* Fetches all teams in a league, sorted alphabetically by name. */
export const getTeamsByLeague = async (
  leagueId: string | number | null,
): Promise<LeagueTeam[]> => {
  if (leagueId === null) return [];

  try {
    const { data, error } = await getHelper(
      table.teams,
      'id, name, league_id, notes, created_at, updated_at',
    )
      .eq('league_id', leagueId)
      .is('archived_at', null)
      .order('name', { ascending: true });

    if (error) throw new Error(error.message);

    return (data || []) as unknown as LeagueTeam[];
  } catch (err) {
    throw err instanceof Error
      ? err
      : new Error('Unexpected error while fetching teams.');
  }
};

/* Fetches league summaries for the authenticated user. */
export const getMyLeagueSummaries = async (): Promise<LeagueSummary[]> => {
  const { data, error } = await supabase.rpc('get_my_league_summaries');

  if (error) {
    throw new Error(`Error fetching league summaries: ${error.message}`);
  }

  return (data ?? []) as LeagueSummary[];
};
