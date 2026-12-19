import { calculateMatchPoints } from './scores';
import {
  LeagueStatistics,
  TeamStanding,
  WeeklyStatistic
} from '../utils/type';
import type {
  LeagueBlock,
  LeagueTeam,
  MatchData,
  MatchesByBlock,
} from '../utils/interfaces';

const isBlind = (team: { name?: string | null }) =>
  String(team.name ?? '')
    .trim()
    .toLowerCase() === 'blind';

/** Builds standings and weekly summaries from saved timetable and score data. */
export function buildLeagueStatistics(
  matchesByBlock: MatchesByBlock,
  teams: LeagueTeam[],
  blocks: LeagueBlock[],
  setupConfig: Record<string, unknown>,
  gamesPerWeek: number,
  playersPerGame: number,
): LeagueStatistics {
  const matches = Object.values(matchesByBlock).flat();
  const blockNumbers = new Map(
    blocks.map((block) => [String(block.id), Number(block.number)]),
  );
  const standings = new Map<string, TeamStanding>();
  teams
    .filter((team) => team.name.trim().toLowerCase() !== 'blind')
    .forEach((team) => {
      standings.set(String(team.id), {
        id: String(team.id),
        name: team.name,
        matches: 0,
        games: 0,
        wins: 0,
        points: 0,
        pins: 0,
      });
    });
  const weeklyMap = new Map<string, WeeklyStatistic>();
  const standingsByBlock = new Map<string, Map<string, TeamStanding>>();

  const totalForTeam = (team: MatchData['team1']) =>
    team.players.reduce((total, player) => {
      let enteredGames = 0;
      const scratch = Array.from({ length: gamesPerWeek }, (_, index) => {
        const value = player[`g${index + 1}`];
        if (value === undefined || value === null) return 0;
        enteredGames += 1;
        return Number(value) || 0;
      }).reduce((sum, score) => sum + score, 0);
      return total + scratch + (Number(player.hdc) || 0) * enteredGames;
    }, 0);

  const countEnteredGames = (team: MatchData['team1']) =>
    isBlind(team)
      ? 0
      : team.players.reduce(
        (count, player) =>
          count +
            Array.from({ length: gamesPerWeek }, (_, index) => {
              const score = player[`g${index + 1}`];
              return score !== undefined && score !== null ? 1 : 0;
            }).reduce<number>((sum, entered) => sum + entered, 0),
        0,
      );

  matches.forEach((match) => {
    const blockId = String(match.block_id);
    const blockStandings =
      standingsByBlock.get(blockId) ?? new Map<string, TeamStanding>();
    teams
      .filter((team) => team.name.trim().toLowerCase() !== 'blind')
      .forEach((team) => {
        if (!blockStandings.has(String(team.id)))
          blockStandings.set(String(team.id), {
            id: String(team.id),
            name: team.name,
            matches: 0,
            games: 0,
            wins: 0,
            points: 0,
            pins: 0,
          });
      });
    standingsByBlock.set(blockId, blockStandings);
    const week = Number(match.week_number);
    const weekKey = `${blockId}:${week}`;
    const weekly = weeklyMap.get(weekKey) ?? {
      blockId,
      blockNumber: blockNumbers.get(blockId) ?? (Number(blockId) || 0),
      week,
      matches: 0,
      completed: 0,
      totalPins: 0,
    };
    const team1Standing = isBlind(match.team1)
      ? undefined
      : standings.get(String(match.team1.id));
    const team2Standing = isBlind(match.team2)
      ? undefined
      : standings.get(String(match.team2.id));
    const blockTeam1 = isBlind(match.team1)
      ? undefined
      : blockStandings.get(String(match.team1.id));
    const blockTeam2 = isBlind(match.team2)
      ? undefined
      : blockStandings.get(String(match.team2.id));

    // Synthetic Blind fixtures are excluded from official schedule counts.
    if (team1Standing || team2Standing) {
      weekly.matches += 1;
      if (team1Standing) team1Standing.matches += 1;
      if (team2Standing) team2Standing.matches += 1;
      if (blockTeam1) blockTeam1.matches += 1;
      if (blockTeam2) blockTeam2.matches += 1;
    }

    // Count actual player games as soon as that side is saved. For example,
    // 4 players × 3 games × 4 weeks = 48 games, even if an opponent is pending.
    const savedSides = match.scoreState?.savedSides ?? [];
    const includeTeam1Games =
      match.status === 'completed' || savedSides.includes('team1');
    const includeTeam2Games =
      match.status === 'completed' || savedSides.includes('team2');
    const team1Games = includeTeam1Games ? countEnteredGames(match.team1) : 0;
    const team2Games = includeTeam2Games ? countEnteredGames(match.team2) : 0;
    const team1Pins = includeTeam1Games ? totalForTeam(match.team1) : 0;
    const team2Pins = includeTeam2Games ? totalForTeam(match.team2) : 0;
    if (team1Standing) team1Standing.games += team1Games;
    if (team2Standing) team2Standing.games += team2Games;
    if (blockTeam1) blockTeam1.games += team1Games;
    if (blockTeam2) blockTeam2.games += team2Games;
    if (team1Standing) team1Standing.pins += team1Pins;
    if (team2Standing) team2Standing.pins += team2Pins;
    if (blockTeam1) blockTeam1.pins += team1Pins;
    if (blockTeam2) blockTeam2.pins += team2Pins;
    weekly.totalPins += team1Pins + team2Pins;

    // A one-sided save earns its stored league points immediately, while the
    // fixture remains incomplete until the other team's scores are saved.
    if (match.status === 'draft') {
      const partialPoints = match.scoreState?.savedPoints ?? {};
      const team1Points = Number(partialPoints.team1) || 0;
      const team2Points = Number(partialPoints.team2) || 0;
      if (team1Standing) {
        team1Standing.points += team1Points;
        if (blockTeam1) blockTeam1.points += team1Points;
      }
      if (team2Standing) {
        team2Standing.points += team2Points;
        if (blockTeam2) blockTeam2.points += team2Points;
      }
    }

    if (match.status === 'completed') {
      const points = calculateMatchPoints({
        match: match as any,
        matchIndex: 0,
        gamesPerWeek,
        activePlayers: [
          {
            team1: match.team1.players.map((player) => player.id),
            team2: match.team2.players.map((player) => player.id),
          },
        ],
        playerScores: [
          {
            team1: Object.fromEntries(
              match.team1.players.map((player) => [
                String(player.id),
                {
                  hdc: player.hdc ?? player.previousHdc ?? 0,
                  ...Object.fromEntries(
                    Array.from({ length: gamesPerWeek }, (_, index) => [
                      `game${index + 1}`,
                      player[`g${index + 1}`] ?? null,
                    ]),
                  ),
                },
              ]),
            ),
            team2: Object.fromEntries(
              match.team2.players.map((player) => [
                String(player.id),
                {
                  hdc: player.hdc ?? player.previousHdc ?? 0,
                  ...Object.fromEntries(
                    Array.from({ length: gamesPerWeek }, (_, index) => [
                      `game${index + 1}`,
                      player[`g${index + 1}`] ?? null,
                    ]),
                  ),
                },
              ]),
            ),
          },
        ],
        config: { ...setupConfig, players_per_game: playersPerGame },
      });
      weekly.completed += 1;
      if (team1Standing) {
        team1Standing.points += points.team1.total;
        if (blockTeam1) {
          blockTeam1.points += points.team1.total;
        }
      }
      if (team2Standing) {
        team2Standing.points += points.team2.total;
        if (blockTeam2) {
          blockTeam2.points += points.team2.total;
        }
      }
      if (team1Standing && team2Standing) {
        if (points.team1.total > points.team2.total) {
          team1Standing.wins += 1;
          if (blockTeam1) blockTeam1.wins += 1;
        } else if (points.team2.total > points.team1.total) {
          team2Standing.wins += 1;
          if (blockTeam2) blockTeam2.wins += 1;
        }
      } else if (team1Standing || team2Standing) {
        const regularTeam = team1Standing ?? team2Standing!;
        const regularPoints = team1Standing
          ? points.team1.total
          : points.team2.total;
        const blindTeamPoints = team1Standing
          ? points.team2.total
          : points.team1.total;
        if (regularPoints > blindTeamPoints) {
          regularTeam.wins += 1;
          (team1Standing ? blockTeam1 : blockTeam2)!.wins += 1;
        }
      }
    }
    weeklyMap.set(weekKey, weekly);
  });

  return {
    matches,
    standings: Array.from(standings.values()).sort(
      (left, right) =>
        right.points - left.points ||
        right.wins - left.wins ||
        right.pins - left.pins ||
        left.name.localeCompare(right.name),
    ),
    weekly: Array.from(weeklyMap.values()).sort(
      (left, right) =>
        left.blockNumber - right.blockNumber || left.week - right.week,
    ),
    pointsByBlock: Array.from(standingsByBlock.entries())
      .map(([blockId, blockStandings]) => ({
        blockId,
        blockNumber: blockNumbers.get(blockId) ?? (Number(blockId) || 0),
        teams: Array.from(blockStandings.values()).sort(
          (left, right) =>
            right.points - left.points ||
            right.wins - left.wins ||
            right.pins - left.pins ||
            left.name.localeCompare(right.name),
        ),
      }))
      .sort((left, right) => left.blockNumber - right.blockNumber),
  };
}
