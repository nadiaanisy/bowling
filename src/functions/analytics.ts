import { calculateIndividualPlayerPoints } from './scores';
import { AnalyticsScoreType } from '../utils/type';
import type {
  AnalyticsData,
  AnalyticsPlayerSession,
  AnalyticsSession,
  MatchData,
  MatchesByBlock,
} from '../utils/interfaces';

export const fmt = (value: number) =>
  Number.isFinite(value)
    ? value.toLocaleString(undefined, { maximumFractionDigits: 2 })
    : '—';

const isBlind = (name: string | null | undefined) =>
  String(name ?? '')
    .trim()
    .toLowerCase() === 'blind';

const readGame = (
  player: MatchData['team1']['players'][number],
  index: number,
) => {
  const value = player[`g${index + 1}`];
  return value === undefined || value === null
    ? null
    : Number.isFinite(Number(value))
      ? Number(value)
      : null;
};

export function buildAnalyticsData(
  matchesByBlock: MatchesByBlock,
  blocks: Array<{ id: string | number; number: number }>,
  gamesPerWeek: number,
  playersPerGame = 4,
  blindScore = 120,
): AnalyticsData {
  const blockNumbers = new Map(
    blocks.map((block) => [String(block.id), Number(block.number)]),
  );
  const matches = Object.values(matchesByBlock)
    .flat()
    .slice()
    .sort(
      (left, right) =>
        (blockNumbers.get(String(left.block_id)) ?? Number(left.block_id)) -
          (blockNumbers.get(String(right.block_id)) ??
            Number(right.block_id)) ||
        left.week_number - right.week_number ||
        String(left.scheduled_date ?? '').localeCompare(
          String(right.scheduled_date ?? ''),
        ) ||
        left.match_id - right.match_id,
    );

  const sessionMap = new Map<string, AnalyticsSession>();
  const rawRows: Array<
    Omit<AnalyticsPlayerSession, 'average' | 'leagueAverage'>
  > = [];
  let incompleteGames = 0;
  let incompleteMatches = 0;
  const maxGames = Math.max(1, Math.floor(gamesPerWeek));

  matches.forEach((match) => {
    const blockId = String(match.block_id);
    const blockNumber = blockNumbers.get(blockId) ?? (Number(blockId) || 0);
    const week = Number(match.week_number) || 0;
    const sessionKey = `${blockId}:${week}`;
    if (!sessionMap.has(sessionKey)) {
      sessionMap.set(sessionKey, {
        key: sessionKey,
        blockId,
        blockNumber,
        week,
        date: match.scheduled_date ?? null,
        label: `Block ${blockNumber} · Week ${week}`,
        order: 0,
        incompleteMatches: 0,
        incompleteGames: 0,
      });
    }
    const session = sessionMap.get(sessionKey)!;
    if (
      match.scheduled_date &&
      (!session.date || match.scheduled_date > session.date)
    )
      session.date = match.scheduled_date;

    if (match.status !== 'completed') {
      incompleteMatches += 1;
      session.incompleteMatches += 1;
    }
    const individualPoints =
      match.status === 'completed'
        ? calculateIndividualPlayerPoints({
            match: match as any,
            matchIndex: 0,
            gamesPerWeek: maxGames,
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
                      hdc: player.hdc ?? 0,
                      ...Object.fromEntries(
                        Array.from({ length: maxGames }, (_, index) => [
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
                      hdc: player.hdc ?? 0,
                      ...Object.fromEntries(
                        Array.from({ length: maxGames }, (_, index) => [
                          `game${index + 1}`,
                          player[`g${index + 1}`] ?? null,
                        ]),
                      ),
                    },
                  ]),
                ),
              },
            ],
            config: {
              players_per_game: playersPerGame,
              blind_score: blindScore,
            },
          })
        : match.status === 'draft'
          ? {
              team1: match.scoreState?.savedPlayerPoints?.team1 ?? {},
              team2: match.scoreState?.savedPlayerPoints?.team2 ?? {},
            }
          : { team1: {}, team2: {} };
    [match.team1, match.team2].forEach((team, teamIndex) => {
      if (isBlind(team.name)) return;
      const sidePoints =
        teamIndex === 0 ? individualPoints.team1 : individualPoints.team2;
      team.players.forEach((player) => {
        const games = Array.from({ length: maxGames }, (_, index) =>
          readGame(player, index),
        );
        const validGames = games.filter(
          (score): score is number => score !== null,
        );
        const missingGames = maxGames - validGames.length;
        if (missingGames > 0) {
          incompleteGames += missingGames;
          session.incompleteGames += missingGames;
        }
        if (!validGames.length) return;
        const handicap = Number(player.hdc) || 0;
        const scratch = validGames.reduce((sum, score) => sum + score, 0);
        const adjustedGames = validGames.map((score) => score + handicap);
        rawRows.push({
          key: `${match.match_id}:${player.id}`,
          playerId: String(player.id),
          playerName: player.name,
          teamId: String(team.id),
          teamName: team.name,
          sessionKey,
          blockId,
          blockNumber,
          week,
          date: match.scheduled_date ?? null,
          games: validGames,
          handicap,
          scratch,
          handicapPins: handicap * validGames.length,
          total: scratch + handicap * validGames.length,
          points: Number(sidePoints[String(player.id)] ?? 0),
          missingGames,
          highGame: Math.max(...adjustedGames),
          highSeries: adjustedGames.reduce((sum, score) => sum + score, 0),
        });
      });
    });
  });

  const sessions = Array.from(sessionMap.values()).sort(
    (left, right) =>
      left.blockNumber - right.blockNumber ||
      left.week - right.week ||
      String(left.date ?? '').localeCompare(String(right.date ?? '')),
  );
  sessions.forEach((session, index) => (session.order = index));

  const byPlayerSession = new Map<string, typeof rawRows>();
  rawRows.forEach((row) => {
    const key = `${row.playerId}:${row.sessionKey}`;
    byPlayerSession.set(key, [...(byPlayerSession.get(key) ?? []), row]);
  });

  const playerSessionRows = Array.from(byPlayerSession.values()).map((rows) => {
    const sortedRows = rows
      .slice()
      .sort((left, right) => left.key.localeCompare(right.key));
    const last = sortedRows[sortedRows.length - 1];
    const games = sortedRows.flatMap((row) => row.games);
    const scratch = sortedRows.reduce((sum, row) => sum + row.scratch, 0);
    const handicapPins = sortedRows.reduce(
      (sum, row) => sum + row.handicapPins,
      0,
    );
    const validGames = games.length;
    return {
      ...last,
      key: `${last.playerId}:${last.sessionKey}`,
      games,
      scratch,
      points: sortedRows.reduce((sum, row) => sum + row.points, 0),
      handicapPins,
      total: scratch + handicapPins,
      missingGames: sortedRows.reduce((sum, row) => sum + row.missingGames, 0),
      highGame: Math.max(...sortedRows.map((row) => row.highGame)),
      highSeries: sortedRows.reduce((sum, row) => sum + row.highSeries, 0),
      average: validGames ? scratch / validGames : 0,
      leagueAverage: 0,
    };
  });

  const rowsByPlayer = new Map<string, AnalyticsPlayerSession[]>();
  playerSessionRows
    .sort((left, right) => {
      const leftOrder =
        sessions.find((session) => session.key === left.sessionKey)?.order ?? 0;
      const rightOrder =
        sessions.find((session) => session.key === right.sessionKey)?.order ??
        0;
      return (
        leftOrder - rightOrder ||
        left.playerName.localeCompare(right.playerName)
      );
    })
    .forEach((row) => {
      const rows = rowsByPlayer.get(row.playerId) ?? [];
      const prior = rows[rows.length - 1];
      const gamesPlayed = (prior?.games.length ?? 0) + row.games.length;
      const totalScratch = (prior?.scratch ?? 0) + row.scratch;
      rows.push({
        ...row,
        average: gamesPlayed ? totalScratch / gamesPlayed : 0,
        games: row.games,
      });
      rowsByPlayer.set(row.playerId, rows);
    });

  const leagueAverages = new Map<string, { total: number; players: number }>();
  rowsByPlayer.forEach((rows) =>
    rows.forEach((row) => {
      const current = leagueAverages.get(row.sessionKey) ?? {
        total: 0,
        players: 0,
      };
      current.total += row.average;
      current.players += 1;
      leagueAverages.set(row.sessionKey, current);
    }),
  );
  const playerSessions = Array.from(rowsByPlayer.values())
    .flat()
    .map((row) => {
      const league = leagueAverages.get(row.sessionKey);
      return {
        ...row,
        leagueAverage: league?.players ? league.total / league.players : 0,
      };
    });

  const playerNames = new Map<
    string,
    { id: string; name: string; teamName: string }
  >();
  playerSessions.forEach((row) => {
    const existing = playerNames.get(row.playerId);
    playerNames.set(row.playerId, {
      id: row.playerId,
      name: row.playerName,
      teamName:
        existing && existing.teamName !== row.teamName
          ? 'Multiple teams'
          : row.teamName,
    });
  });

  return {
    sessions,
    playerSessions,
    teamNames: Array.from(new Set(rawRows.map((row) => row.teamName))).sort(
      (a, b) => a.localeCompare(b),
    ),
    playerNames: Array.from(playerNames.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    incompleteMatches,
    incompleteGames,
    gamesPerWeek: maxGames,
  };
}

export const getAnalyticsScore = (
  row: AnalyticsPlayerSession,
  scoreType: AnalyticsScoreType,
) => {
  if (scoreType === 'scratch') return row.scratch;
  if (scoreType === 'handicap') return row.handicapPins;
  return row.total;
};

export const getAnalyticsGame = (
  score: number,
  handicap: number,
  scoreType: AnalyticsScoreType,
) =>
  scoreType === 'scratch'
    ? score
    : scoreType === 'handicap'
      ? handicap
      : score + handicap;
