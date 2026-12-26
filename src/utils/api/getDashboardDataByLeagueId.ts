import {
  DashboardData,
  MatchData
} from '../interfaces';
import {
  sql_query,
  table
} from '../constants/db';
import { getHelper } from '../supabase/supabaseHelper';
import { getAllMatchesGroupedByMatchAndBlock } from './getAllMatchesGroupedByMatchAndBlock';

/** Checks whether a team is the system's Blind team. */
const isBlindTeam = (name?: string | null): boolean =>
  name?.trim().toLowerCase() === 'blind';

/** Safely converts a value to a number. */
const toNumber = (value: string | number | null | undefined): number =>
  Number(value) || 0;

/** Extracts the database block ID from the grouped block key. */
const getBlockId = (blockKey: string): string =>
  blockKey.startsWith('block') ? blockKey.slice('block'.length) : blockKey;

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
      (team) => !isBlindTeam(team.name),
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

    // 3. Fetch league blocks
    const {
      data: leagueBlocks,
      count: blockCount,
      error: blocksError,
    } = await getHelper(table.blocks, 'id, number', {
      count: 'exact',
    })
      .eq('league_id', leagueId)
      .order('number', { ascending: true });

    if (blocksError) {
      throw new Error(`Error fetching blocks: ${blocksError.message}`);
    }

    // Map database block IDs to actual block numbers
    const blocks = (leagueBlocks ?? []) as unknown as Array<{
      id: string | number;
      number: number;
    }>;

    const blockNumberById = new Map<string, number>(
      blocks.map((block) => [String(block.id), Number(block.number)]),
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
    (Object.entries(allMatches) as [string, MatchData[]][]).forEach(
      ([blockKey, matches]) => {
        const blockId = getBlockId(blockKey);
        const blockNumber = blockNumberById.get(blockId);

        if (blockNumber === undefined) {
          console.warn(
            `Block ID ${blockId} was not found in the league blocks.`,
          );
          return;
        }

        const stats = {
          completed: 0,
          pending: 0,
          total: 0,
        };

        matches.forEach((match) => {
          // Exclude matches where either team is Blind
          if (isBlindTeam(match.team1.name) || isBlindTeam(match.team2.name)) {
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
          const blockWeek = `${blockId}-week-${week}`;

          matchesPerWeek[blockWeek] = (matchesPerWeek[blockWeek] ?? 0) + 1;
        });

        blockStats[String(blockNumber)] = stats;
      },
    );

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

    // 8. Calculate upcoming matches
    const upcomingMatches = Object.entries(allMatches)
      .flatMap(([blockKey, matches]) => {
        const blockId = getBlockId(blockKey);
        const blockNumber = blockNumberById.get(blockId);

        if (blockNumber === undefined) {
          return [];
        }

        return matches
          .filter(
            (match) =>
              match.status !== 'completed' &&
              !isBlindTeam(match.team1.name) &&
              !isBlindTeam(match.team2.name),
          )
          .map((match) => ({
            match_id: match.match_id,
            block_number: blockNumber,
            week_number: match.week_number,
            lane: match.lane,
            team1_name: match.team1.name || 'Team 1',
            team2_name: match.team2.name || 'Team 2',
          }));
      })
      .sort(
        (a, b) =>
          a.block_number - b.block_number ||
          toNumber(a.week_number) - toNumber(b.week_number) ||
          toNumber(a.lane) - toNumber(b.lane),
      );

    // 9. Return dashboard summary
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
    console.error('Failed to fetch dashboard data:', error);

    throw error instanceof Error
      ? error
      : new Error('Unable to load dashboard data.');
  }
};
