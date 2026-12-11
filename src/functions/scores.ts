import {
ScoreRecord,
MatchPointsSummary
} from '../utils/type';
import { addPlayerToTeam } from '../utils/api/add';
import { getAllMatchesDataByWeekAndBlock } from '../utils/api/get';
import {
touchLeagueUpdatedAt,
touchTeamUpdatedAt
} from '../utils/api/update';
import type { HandicapSetting } from '../utils/interfaces';
import { toast } from 'sonner';

export const createPlayerFromScores = async (args: {
  name: string;
  teamId: string;
  leagueId: string | number | null;
  type: 'regular' | 'substitute';
  gender: string;
  week: string;
  blockId: number | null;
  setScores: (matches: any[]) => void;
  setCreating: (creating: boolean) => void;
  onCreated: () => void;
}) => {
  const {
    name,
    teamId,
    leagueId,
    type,
    gender,
    week,
    blockId,
    setScores,
    setCreating,
    onCreated,
  } = args;
  if (!leagueId || !teamId || !name.trim() || !week || !blockId) return;
  setCreating(true);
  try {
    const created = await addPlayerToTeam(name, teamId, leagueId, type, {
      gender: gender || null,
    });
    if (!created) return;

    await Promise.all([
      touchTeamUpdatedAt(teamId, leagueId),
      touchLeagueUpdatedAt(leagueId),
    ]);
    const refreshedMatches = await getAllMatchesDataByWeekAndBlock(
      week,
      blockId,
      leagueId,
    );
    setScores(refreshedMatches);
    onCreated();
    toast.success(
      `${created.name} was added to the team and is ready to select.`,
    );
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : 'Unable to add this player.',
    );
  } finally {
    setCreating(false);
  }
};

/** Places ungraded new bowlers first, then highest handicap; tied handicaps use lower average first. */
export const sortPlayersByLineupRank = <T extends Record<string, any>>(
  players: T[],
): T[] =>
  [...players].sort((left, right) => {
    const leftIsNew = Number(left.historyGames ?? left.games ?? 0) <= 0;
    const rightIsNew = Number(right.historyGames ?? right.games ?? 0) <= 0;
    if (leftIsNew !== rightIsNew) return leftIsNew ? -1 : 1;
    const handicapDifference =
      Number(right.hdc ?? right.previousHdc ?? 0) -
      Number(left.hdc ?? left.previousHdc ?? 0);
    if (handicapDifference !== 0) return handicapDifference;
    return (
      Number(left.avg ?? left.average ?? 0) -
      Number(right.avg ?? right.average ?? 0)
    );
  });

/** Uses the same live, sorted player order as the score table for H2H pairing. */
export const getScoringOrderPlayers = (args: {
  match: ScoreRecord;
  matchIndex: number;
  teamNumber: 1 | 2;
  activePlayers: ScoreRecord;
  playerScores: ScoreRecord;
  gamesPerWeek: number;
}) => {
  const {
    match,
    matchIndex,
    teamNumber,
    activePlayers,
    playerScores,
    gamesPerWeek,
  } = args;
  const team = match[`team${teamNumber}`];
  const teamKey = `team${teamNumber}`;
  const editingSaved = Boolean(
    activePlayers?.[matchIndex]?.[`${teamKey}EditingSaved`],
  );
  const isSaved = Boolean(team?.scoreEntered) && !editingSaved;
  const ids: Array<string | number> = isSaved
    ? (team.players ?? []).map((player: any) => player.id)
    : (activePlayers?.[matchIndex]?.[teamKey] ?? []);
  const rosterPlayers = team.rosterPlayers ?? team.players ?? [];
  const players = ids
    .map((id) =>
      rosterPlayers.find((player: any) => String(player.id) === String(id)),
    )
    .filter(Boolean)
    .map((player: any) => {
      const entered = playerScores?.[matchIndex]?.[teamKey]?.[player.id] ?? {};
      const gameValues = Array.from(
        { length: gamesPerWeek },
        (_, index) => entered[`game${index + 1}`] ?? player[`g${index + 1}`],
      );
      const complete = gameValues.every(
        (score) => score !== undefined && score !== null && score !== '',
      );
      const currentGames = gameValues.filter(
        (score) => score !== undefined && score !== null && score !== '',
      );
      const priorGames = Number(player.historyGames ?? 0) || 0;
      const totalGames = priorGames + (complete ? currentGames.length : 0);
      const currentScratch = currentGames.reduce<number>(
        (sum, score) => sum + Number(score),
        0,
      );
      const historicalAverage =
        priorGames > 0
          ? (Number(player.historyScratch) || 0) / priorGames
          : null;
      const lineupAverage =
        historicalAverage ??
        (currentGames.length > 0 ? currentScratch / currentGames.length : 0);
      const average =
        totalGames > 0
          ? Number(
              (
                ((Number(player.historyScratch) || 0) +
                  (complete ? currentScratch : 0)) /
                totalGames
              ).toFixed(2),
            )
          : Number(player.avg ?? player.average ?? 0) || 0;
      return {
        ...player,
        hdc: Number(entered.hdc ?? player.previousHdc ?? player.hdc ?? 0) || 0,
        avg: complete
          ? average
          : Number(player.avg ?? player.average ?? 0) || 0,
        _lineupAverage: Number(lineupAverage.toFixed(2)),
        _scoreEntryComplete: complete,
      };
    });
  const manualOrder = Boolean(
    activePlayers?.[matchIndex]?.[`${teamKey}ManualOrder`],
  );
  if (isSaved || manualOrder) return players;
  const ranked = sortPlayersByLineupRank(players);
  const allScoresComplete =
    ranked.length > 0 &&
    ranked.every((player: any) => player._scoreEntryComplete);
  if (allScoresComplete) {
    return ranked.sort(
      (left: any, right: any) =>
        Number(right.hdc) - Number(left.hdc) ||
        Number(left._lineupAverage ?? left.avg ?? 0) -
          Number(right._lineupAverage ?? right.avg ?? 0),
    );
  }
  return ranked.sort(
    (left: any, right: any) =>
      Number(Boolean(right._scoreEntryComplete)) -
      Number(Boolean(left._scoreEntryComplete)),
  );
};

/** Reorders a team's selected players and locks that match's explicit lineup order. */
export const reorderMatchLineup = (
  matchIndex: number,
  teamNumber: 1 | 2,
  draggedPlayerId: string | number,
  targetPlayerId: string | number,
  setActivePlayers: (update: (current: ScoreRecord) => ScoreRecord) => void,
  placeAfter = false,
) => {
  if (String(draggedPlayerId) === String(targetPlayerId)) return;
  const teamKey = `team${teamNumber}`;
  setActivePlayers((current) => {
    const match = current[matchIndex];
    const currentIds: Array<string | number> = match?.[teamKey] ?? [];
    const fromIndex = currentIds.findIndex(
      (id) => String(id) === String(draggedPlayerId),
    );
    const targetIndex = currentIds.findIndex(
      (id) => String(id) === String(targetPlayerId),
    );
    if (fromIndex < 0 || targetIndex < 0) return current;
    const reordered = [...currentIds];
    const [movedPlayer] = reordered.splice(fromIndex, 1);
    const adjustedTargetIndex = reordered.findIndex(
      (id) => String(id) === String(targetPlayerId),
    );
    reordered.splice(
      adjustedTargetIndex + (placeAfter ? 1 : 0),
      0,
      movedPlayer,
    );
    return {
      ...current,
      [matchIndex]: {
        ...(match ?? {}),
        [teamKey]: reordered,
        [`${teamKey}ManualOrder`]: true,
      },
    };
  });
};

/** Calculates head-to-head points from the league's setup_config scoring rules. */
export const calculateMatchPoints = (args: {
  match: ScoreRecord;
  matchIndex: number;
  gamesPerWeek: number;
  activePlayers: ScoreRecord;
  playerScores: ScoreRecord;
  config: ScoreRecord;
}): MatchPointsSummary => {
  const {
    match,
    matchIndex,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config,
  } = args;
  const result = (teamNumber: 1 | 2) => {
    const team = match[`team${teamNumber}`];
    const blind =
      String(team?.name ?? '')
        .trim()
        .toLowerCase() === 'blind';
    const blindPlayerCount = Math.max(1, Number(config.players_per_game) || 1);
    const blindScore = Math.max(0, Number(config.blind_score) || 0);
    const players = blind
      ? Array.from({ length: blindPlayerCount }, (_, index) => ({
          id: `blind-${index + 1}`,
          name: `Blind Player ${index + 1}`,
          hdc: 0,
          avg: blindScore,
          isBlindPlayer: true,
        }))
      : getScoringOrderPlayers({
          match,
          matchIndex,
          teamNumber,
          activePlayers,
          playerScores,
          gamesPerWeek,
        });
    let complete = blind || players.length > 0;
    const gameScores = players.map((player: any) => {
      if (blind) {
        return {
          player,
          games: Array.from({ length: gamesPerWeek }, () => blindScore),
          handicapPerGame: 0,
        };
      }
      const entered =
        playerScores?.[matchIndex]?.[teamKey(teamNumber)]?.[player.id] ?? {};
      const handicap =
        Number(entered.hdc ?? player.hdc ?? player.previousHdc ?? 0) || 0;
      const games = Array.from({ length: gamesPerWeek }, (_, index) => {
        const raw = entered[`game${index + 1}`] ?? player[`g${index + 1}`];
        return raw === undefined || raw === null || raw === ''
          ? null
          : Number(raw);
      });
      for (let index = 0; index < gamesPerWeek; index += 1) {
        const raw = entered[`game${index + 1}`] ?? player[`g${index + 1}`];
        if (raw === undefined || raw === null || raw === '') complete = false;
      }
      return { player, games, handicapPerGame: handicap };
    });
    const gameComplete = Array.from(
      { length: gamesPerWeek },
      (_, gameIndex) =>
        players.length > 0 &&
        gameScores.every((player) => player.games[gameIndex] !== null),
    );
    const byGame = Array.from({ length: gamesPerWeek }, (_, gameIndex) =>
      gameScores.reduce(
        (sum, player) =>
          sum + (Number(player.games[gameIndex]) || 0) + player.handicapPerGame,
        0,
      ),
    );
    return {
      name: team?.name ?? `Team ${teamNumber}`,
      blind,
      complete,
      players: gameScores,
      gameComplete,
      byGame,
      series: byGame.reduce<number>((sum, score) => sum + Number(score), 0),
      scratchSeries: gameScores.reduce<number>(
        (sum, player) =>
          sum +
          player.games.reduce<number>(
            (total, score) => total + Number(score ?? 0),
            0,
          ),
        0,
      ),
    };
  };
  const sides = [result(1), result(2)] as const;
  const summaries = sides.map((side) => ({
    name: side.name,
    teamGames: 0,
    teamOverall: 0,
    teamSeries: 0,
    individual: 0,
    bonuses: 0,
    peterson: 0,
    gamePoints: Array.from({ length: gamesPerWeek }, () => 0),
    total: 0,
  }));
  const complete = sides.every((side) => side.blind || side.complete);
  const blindMatch = sides.some((side) => side.blind);
  if (sides.some((side) => !side.blind && side.players.length === 0)) {
    return { team1: summaries[0], team2: summaries[1], complete, blindMatch };
  }

  const numeric = (key: string, fallback = 0) => {
    const value = Number(config[key] ?? fallback);
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  };
  const awardComparison = (
    left: number,
    right: number,
    points: number,
    onTie: (left: number, right: number) => void,
  ) => {
    if (left > right) return [points, 0];
    if (right > left) return [0, points];
    onTie(points / 2, points / 2);
    return [points / 2, points / 2];
  };
  const tieTeamPoints = numeric(
    'team_tie_points',
    numeric('team_win_points') / 2,
  );
  const teamGameDisplayPoints = numeric('team_win_points') / 2;
  const teamLossDisplayPoints = numeric('team_loss_points') / 2;
  const teamTieDisplayPoints = tieTeamPoints / 2;
  for (let gameIndex = 0; gameIndex < gamesPerWeek; gameIndex += 1) {
    if (!sides[0].gameComplete[gameIndex] || !sides[1].gameComplete[gameIndex])
      continue;
    const leftScore = sides[0].byGame[gameIndex];
    const rightScore = sides[1].byGame[gameIndex];
    if (leftScore === rightScore) {
      summaries[0].teamGames += tieTeamPoints;
      summaries[1].teamGames += tieTeamPoints;
      summaries[0].gamePoints[gameIndex] += teamTieDisplayPoints;
      summaries[1].gamePoints[gameIndex] += teamTieDisplayPoints;
    } else if (leftScore > rightScore) {
      summaries[0].teamGames += numeric('team_win_points');
      summaries[1].teamGames += numeric('team_loss_points');
      summaries[0].gamePoints[gameIndex] += teamGameDisplayPoints;
      summaries[1].gamePoints[gameIndex] += teamLossDisplayPoints;
    } else {
      summaries[0].teamGames += numeric('team_loss_points');
      summaries[1].teamGames += numeric('team_win_points');
      summaries[0].gamePoints[gameIndex] += teamLossDisplayPoints;
      summaries[1].gamePoints[gameIndex] += teamGameDisplayPoints;
    }
  }
  if (complete) {
    // Compare the complete series for regular and Blind matches alike. Blind
    // supplies its configured score as the comparison, but never receives points.
    const [left, right] = awardComparison(
      sides[0].series,
      sides[1].series,
      numeric('team_win_points'),
      () => {},
    );
    if (!sides[0].blind) summaries[0].teamOverall = left;
    if (!sides[1].blind) summaries[1].teamOverall = right;
  }
  // Award the documented 1 point for the higher team series in regular and
  // Blind matches. Blind is only a comparison score and cannot receive points.
  // If both scheduled sides are Blind, there is no real team to award points to.
  if (complete && !(sides[0].blind && sides[1].blind)) {
    const [left, right] = awardComparison(
      sides[0].series,
      sides[1].series,
      1,
      () => {},
    );
    if (!sides[0].blind) summaries[0].teamSeries += left;
    if (!sides[1].blind) summaries[1].teamSeries += right;
  }

  const gameWinPoints = numeric('game_win_points');
  const seriesWinPoints = numeric('series_win_points');
  const pairedPlayers = Math.min(
    sides[0].players.length,
    sides[1].players.length,
  );
  for (let playerIndex = 0; playerIndex < pairedPlayers; playerIndex += 1) {
    const player1 = sides[0].players[playerIndex];
    const player2 = sides[1].players[playerIndex];
    for (let gameIndex = 0; gameIndex < gamesPerWeek; gameIndex += 1) {
      if (
        player1.games[gameIndex] === null ||
        player2.games[gameIndex] === null
      )
        continue;
      const score1 = Number(player1.games[gameIndex]) + player1.handicapPerGame;
      const score2 = Number(player2.games[gameIndex]) + player2.handicapPerGame;
      const [left, right] = awardComparison(
        score1,
        score2,
        gameWinPoints,
        () => {},
      );
      summaries[0].individual += left;
      summaries[1].individual += right;
      summaries[0].gamePoints[gameIndex] += left;
      summaries[1].gamePoints[gameIndex] += right;
    }
    if (
      player1.games.every((score: number | null) => score !== null) &&
      player2.games.every((score: number | null) => score !== null)
    ) {
      const series1 =
        player1.games.reduce<number>(
          (sum, score) => sum + Number(score ?? 0),
          0,
        ) +
        player1.handicapPerGame * gamesPerWeek;
      const series2 =
        player2.games.reduce<number>(
          (sum, score) => sum + Number(score ?? 0),
          0,
        ) +
        player2.handicapPerGame * gamesPerWeek;
      const [left, right] = awardComparison(
        series1,
        series2,
        seriesWinPoints,
        () => {},
      );
      summaries[0].individual += left;
      summaries[1].individual += right;
    }
  }

  const highGameScoresBySide = sides.map((side) =>
    Math.max(
      0,
      ...side.players.flatMap((player) =>
        player.games.map((game) => Number(game ?? 0) + player.handicapPerGame),
      ),
    ),
  );
  if (complete && config.individual_high_game === true) {
    const high = Math.max(...highGameScoresBySide);
    const winners = highGameScoresBySide.flatMap((value, index) =>
      value === high ? [index] : [],
    );
    winners.forEach((sideIndex) => {
      summaries[sideIndex].bonuses += 1 / winners.length;
    });
  }
  const highSeriesBySide = sides.map((side) =>
    Math.max(
      0,
      ...side.players.map(
        (player) =>
          player.games.reduce<number>(
            (sum, game) => sum + Number(game ?? 0),
            0,
          ) +
          player.handicapPerGame * gamesPerWeek,
      ),
    ),
  );
  if (complete && config.individual_high_series === true) {
    const high = Math.max(...highSeriesBySide);
    const winners = highSeriesBySide.flatMap((value, index) =>
      value === high ? [index] : [],
    );
    winners.forEach((sideIndex) => {
      summaries[sideIndex].bonuses += 1 / winners.length;
    });
  }

  // Compare scratch pinfall against the players' combined expected scratch
  // average for this many games. Handicap is not scratch and must not make a
  // team qualify for this bonus by itself.
  if (complete && (config.team_above_average === true || blindMatch)) {
    sides.forEach((side, index) => {
      const teamAverage = side.players.reduce((sum: number, player: any) => {
        const storedAverage =
          Number(player.player.avg ?? player.player.average) || 0;
        const historyGames = Number(player.player.historyGames) || 0;
        const historyScratch = Number(player.player.historyScratch);
        const historyAverage =
          historyGames > 0 && Number.isFinite(historyScratch)
            ? historyScratch / historyGames
            : 0;
        const enteredScores = player.games.filter(
          (score: number | null) => score !== null,
        );
        const currentAverage = enteredScores.length
          ? enteredScores.reduce(
              (total: number, score: number) => total + score,
              0,
            ) / enteredScores.length
          : 0;
        const average =
          storedAverage > 0 ? storedAverage : historyAverage || currentAverage;
        return sum + average * gamesPerWeek;
      }, 0);
      if (teamAverage > 0 && side.scratchSeries > teamAverage)
        summaries[index].bonuses += 1;
    });
  }
  if (complete && config.enable_peterson === true) {
    const per200 = numeric('peterson_points');
    sides.forEach((side, index) => {
      if (!side.blind) {
        summaries[index].peterson =
          Math.round((side.series / 200) * per200 * 100) / 100;
      }
    });
  }
  summaries.forEach((summary, index) => {
    // Blind is a synthetic schedule opponent. It supplies a comparison score,
    // but never receives league points itself.
    if (sides[index]?.blind) {
      summary.teamGames = 0;
      summary.teamOverall = 0;
      summary.teamSeries = 0;
      summary.individual = 0;
      summary.bonuses = 0;
      summary.peterson = 0;
      summary.gamePoints = summary.gamePoints.map(() => 0);
    }
    summary.total =
      summary.teamGames +
      summary.teamOverall +
      summary.teamSeries +
      summary.individual +
      summary.bonuses +
      summary.peterson;
  });
  if (
    (match.points_source === 'recap' || match.points_source === 'manual') &&
    match.recap_points &&
    typeof match.recap_points === 'object'
  ) {
    (['team1', 'team2'] as const).forEach((key, index) => {
      const recapTotal = Number(match.recap_points[key]);
      if (
        !sides[index].blind &&
        Number.isFinite(recapTotal) &&
        recapTotal >= 0
      ) {
        summaries[index].total = Math.round(recapTotal * 100) / 100;
      }
    });
  }
  return { team1: summaries[0], team2: summaries[1], complete, blindMatch };
};

/** Returns individual game winners using scratch score plus that player's handicap. */
export const getIndividualGameWinners = (args: {
  match: ScoreRecord;
  matchIndex: number;
  gamesPerWeek: number;
  activePlayers: ScoreRecord;
  playerScores: ScoreRecord;
  config: ScoreRecord;
}): Record<'team1' | 'team2', Record<string, boolean[]>> => {
  const {
    match,
    matchIndex,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config,
  } = args;
  const teams = ([1, 2] as const).map((teamNumber) => {
    const team = match[`team${teamNumber}`];
    if (
      String(team?.name ?? '')
        .trim()
        .toLowerCase() === 'blind'
    ) {
      const count = Math.max(1, Number(config.players_per_game) || 1);
      const blindScore = Math.max(0, Number(config.blind_score) || 0);
      return Array.from({ length: count }, (_, index) => ({
        id: `blind-${index + 1}`,
        hdc: 0,
        ...Object.fromEntries(
          Array.from({ length: gamesPerWeek }, (_, gameIndex) => [
            `g${gameIndex + 1}`,
            blindScore,
          ]),
        ),
      }));
    }
    return getScoringOrderPlayers({
      match,
      matchIndex,
      teamNumber,
      activePlayers,
      playerScores,
      gamesPerWeek,
    });
  });
  const winners: Record<'team1' | 'team2', Record<string, boolean[]>> = {
    team1: {},
    team2: {},
  };
  const pairedPlayers = Math.min(teams[0].length, teams[1].length);
  for (let playerIndex = 0; playerIndex < pairedPlayers; playerIndex += 1) {
    const players = [teams[0][playerIndex], teams[1][playerIndex]] as const;
    for (const teamNumber of [1, 2] as const) {
      winners[`team${teamNumber}`][String(players[teamNumber - 1].id)] =
        Array.from({ length: gamesPerWeek }, () => false);
    }
    for (let gameIndex = 0; gameIndex < gamesPerWeek; gameIndex += 1) {
      const adjusted = players.map((player, sideIndex) => {
        const teamNumber = (sideIndex + 1) as 1 | 2;
        const entered =
          playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[player.id] ?? {};
        const rawScore =
          entered[`game${gameIndex + 1}`] ?? player[`g${gameIndex + 1}`];
        if (rawScore === '' || rawScore === null || rawScore === undefined)
          return null;
        const handicap =
          Number(entered.hdc ?? player.hdc ?? player.previousHdc ?? 0) || 0;
        return Number(rawScore) + handicap;
      });
      if (
        adjusted[0] === null ||
        adjusted[1] === null ||
        adjusted[0] === adjusted[1]
      )
        continue;
      const winningSide = adjusted[0] > adjusted[1] ? 0 : 1;
      const winningTeam = (winningSide + 1) as 1 | 2;
      winners[`team${winningTeam}`][String(players[winningSide].id)][
        gameIndex
      ] = true;
    }
  }
  return winners;
};

/** Calculates per-player game and series points for the Pts table column. */
export const calculateIndividualPlayerPoints = (args: {
  match: ScoreRecord;
  matchIndex: number;
  gamesPerWeek: number;
  activePlayers: ScoreRecord;
  playerScores: ScoreRecord;
  config: ScoreRecord;
}): Record<'team1' | 'team2', Record<string, number>> => {
  const {
    match,
    matchIndex,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config,
  } = args;
  const result: Record<'team1' | 'team2', Record<string, number>> = {
    team1: {},
    team2: {},
  };
  const playersByTeam = ([1, 2] as const).map((teamNumber) => {
    const team = match[`team${teamNumber}`];
    const blind =
      String(team?.name ?? '')
        .trim()
        .toLowerCase() === 'blind';
    const blindPlayerCount = Math.max(1, Number(config.players_per_game) || 1);
    const blindScore = Math.max(0, Number(config.blind_score) || 0);
    const players = blind
      ? Array.from({ length: blindPlayerCount }, (_, index) => ({
          id: `blind-${index + 1}`,
          name: `Blind Player ${index + 1}`,
          hdc: 0,
          avg: blindScore,
          isBlindPlayer: true,
        }))
      : getScoringOrderPlayers({
          match,
          matchIndex,
          teamNumber,
          activePlayers,
          playerScores,
          gamesPerWeek,
        });
    return players.map((player: any) => {
      if (blind) {
        return {
          player,
          handicap: 0,
          games: Array.from({ length: gamesPerWeek }, () => blindScore),
          isBlind: true,
        };
      }
      const entered =
        playerScores?.[matchIndex]?.[teamKey(teamNumber)]?.[player.id] ?? {};
      const handicap =
        Number(entered.hdc ?? player.hdc ?? player.previousHdc ?? 0) || 0;
      const games = Array.from({ length: gamesPerWeek }, (_, index) => {
        const raw = entered[`game${index + 1}`] ?? player[`g${index + 1}`];
        return raw === '' || raw === null || raw === undefined
          ? null
          : Number(raw);
      });
      return { player, handicap, games, isBlind: false };
    });
  });
  const pairedCount = Math.min(
    playersByTeam[0].length,
    playersByTeam[1].length,
  );

  for (let playerIndex = 0; playerIndex < pairedCount; playerIndex += 1) {
    const left = playersByTeam[0][playerIndex];
    const right = playersByTeam[1][playerIndex];
    const leftId = String(left.player.id);
    const rightId = String(right.player.id);
    if (!left.isBlind) result.team1[leftId] = 0;
    if (!right.isBlind) result.team2[rightId] = 0;

    for (let gameIndex = 0; gameIndex < gamesPerWeek; gameIndex += 1) {
      const leftScore = left.games[gameIndex];
      const rightScore = right.games[gameIndex];
      if (leftScore === null || rightScore === null) continue;
      const leftResult = Number(leftScore) + left.handicap;
      const rightResult = Number(rightScore) + right.handicap;
      if (leftResult >= rightResult && !left.isBlind) result.team1[leftId] += 1;
      if (rightResult >= leftResult && !right.isBlind)
        result.team2[rightId] += 1;
    }
    const completeSeries =
      left.games.every((score) => score !== null) &&
      right.games.every((score) => score !== null);
    if (!completeSeries) continue;
    const leftSeries =
      left.games.reduce<number>((sum, score) => sum + Number(score ?? 0), 0) +
      left.handicap * gamesPerWeek;
    const rightSeries =
      right.games.reduce<number>((sum, score) => sum + Number(score ?? 0), 0) +
      right.handicap * gamesPerWeek;
    if (leftSeries >= rightSeries && !left.isBlind) result.team1[leftId] += 1;
    if (rightSeries >= leftSeries && !right.isBlind) result.team2[rightId] += 1;
  }
  return result;
};

const teamKey = (teamNumber: 1 | 2) => `team${teamNumber}`;

export const handleGetActivePlayersForTeam = (
  matchIndex: number,
  teamNumber: 1 | 2,
  team: ScoreRecord,
  activePlayers: ScoreRecord,
) => {
  const ids: Array<string | number> =
    activePlayers?.[matchIndex]?.[teamKey(teamNumber)] ?? [];
  const players: any[] = team?.rosterPlayers ?? team?.players ?? [];
  return ids
    .map((id) => players.find((player) => String(player.id) === String(id)))
    .filter(Boolean);
};

export const handleGetAvailablePlayers = (
  matchIndex: number,
  teamNumber: 1 | 2,
  team: ScoreRecord,
  activePlayers: ScoreRecord,
) => {
  const selectedIds: Array<string | number> =
    activePlayers?.[matchIndex]?.[teamKey(teamNumber)] ?? [];
  return (team?.rosterPlayers ?? team?.players ?? []).filter(
    (player: any) =>
      !selectedIds.some((id) => String(id) === String(player.id)) &&
      String(player.status ?? 'active').toLowerCase() !== 'inactive',
  );
};

/** Replaces a lineup member while keeping the entered game scores in that slot. */
export const replaceMatchPlayer = (args: {
  matchIndex: number;
  teamNumber: 1 | 2;
  playerIndex: number;
  oldPlayerId: string | number;
  newPlayer: Record<string, any>;
  gamesPerWeek: number;
  setActivePlayers: (update: (current: ScoreRecord) => ScoreRecord) => void;
  setPlayerScores: (update: (current: ScoreRecord) => ScoreRecord) => void;
  handicapSettings: HandicapSetting[];
  setupConfig: Record<string, unknown>;
}) => {
  const {
    matchIndex,
    teamNumber,
    playerIndex,
    oldPlayerId,
    newPlayer,
    gamesPerWeek,
    setActivePlayers,
    setPlayerScores,
    handicapSettings,
    setupConfig,
  } = args;
  const teamKey = teamKeyForScores(teamNumber);
  setActivePlayers((current) => {
    const match = current[matchIndex] ?? { team1: [], team2: [] };
    const ids: Array<string | number> = [...(match[teamKey] ?? [])];
    if (
      ids.some(
        (id, index) =>
          index !== playerIndex && String(id) === String(newPlayer.id),
      )
    )
      return current;
    ids[playerIndex] = newPlayer.id;
    return {
      ...current,
      [matchIndex]: {
        ...match,
        [teamKey]: ids,
        [`${teamKey}EditingSaved`]: true,
      },
    };
  });
  setPlayerScores((current) => {
    const match = current[matchIndex] ?? { team1: {}, team2: {} };
    const teamScores = { ...(match[teamKey] ?? {}) };
    const oldScore = teamScores[oldPlayerId] ?? {};
    const gameValues = Array.from(
      { length: gamesPerWeek },
      (_, index) => oldScore[`game${index + 1}`],
    );
    const allGamesEntered = gameValues.every(
      (score) => score !== undefined && score !== null && score !== '',
    );
    const previousHdc = newPlayer.previousHdc;
    let hdc = Number(previousHdc ?? 0) || 0;
    if (allGamesEntered && previousHdc == null) {
      const currentScratch = gameValues.reduce(
        (sum, score) => sum + Number(score),
        0,
      );
      const average =
        gameValues.length > 0 ? currentScratch / gameValues.length : 0;
      hdc = getScoreHandicapFromAverage(
        Number(average.toFixed(2)),
        newPlayer.gender,
        handicapSettings,
        setupConfig,
      );
    }
    delete teamScores[oldPlayerId];
    teamScores[newPlayer.id] = {
      ...oldScore,
      hdc: String(hdc),
      hdcManual: false,
    };
    return {
      ...current,
      [matchIndex]: { ...match, [teamKey]: teamScores },
    };
  });
};

const teamKeyForScores = (teamNumber: 1 | 2) => `team${teamNumber}`;

export const handleAddPlayerToMatch = (
  matchIndex: number,
  teamNumber: 1 | 2,
  playerId: string,
  playersPerGame: number,
  setActivePlayers: (update: (current: ScoreRecord) => ScoreRecord) => void,
  setSelectedPlayerDropdown: (
    update: (current: ScoreRecord) => ScoreRecord,
  ) => void,
) => {
  setActivePlayers((current) => {
    const match = current[matchIndex] ?? { team1: [], team2: [] };
    const key = teamKey(teamNumber);
    const existing: Array<string | number> = match[key] ?? [];
    if (
      existing.length >= playersPerGame ||
      existing.some((id) => String(id) === String(playerId))
    )
      return current;
    return {
      ...current,
      [matchIndex]: { ...match, [key]: [...existing, playerId] },
    };
  });
  setSelectedPlayerDropdown((current) => ({
    ...current,
    [matchIndex]: { ...(current[matchIndex] ?? {}), [teamNumber]: '' },
  }));
};

export const handleScoreChange = (
  matchIndex: number,
  teamNumber: 1 | 2,
  playerId: string | number,
  gameNumber: number,
  value: string,
  setPlayerScores: (update: (current: ScoreRecord) => ScoreRecord) => void,
  calculateAutoHandicap?: (playerScores: ScoreRecord) => number | null,
) => {
  if (value !== '' && (!/^\d+$/.test(value) || Number(value) > 300)) return;
  setPlayerScores((current) => {
    const match = current[matchIndex] ?? { team1: {}, team2: {} };
    const key = teamKey(teamNumber);
    const player = match[key]?.[playerId] ?? {};
    const nextPlayer = { ...player, ['game' + gameNumber]: value };
    if (!player.hdcManual && calculateAutoHandicap) {
      const automaticHandicap = calculateAutoHandicap(nextPlayer);
      if (automaticHandicap !== null)
        nextPlayer.hdc = String(automaticHandicap);
    }
    return {
      ...current,
      [matchIndex]: {
        ...match,
        [key]: { ...(match[key] ?? {}), [playerId]: nextPlayer },
      },
    };
  });
};

export const handleHdcChange = (
  matchIndex: number,
  teamNumber: 1 | 2,
  playerId: string | number,
  value: string,
  setPlayerScores: (update: (current: ScoreRecord) => ScoreRecord) => void,
) => {
  if (value !== '' && (!/^\d+$/.test(value) || Number(value) > 300)) return;
  setPlayerScores((current) => {
    const match = current[matchIndex] ?? { team1: {}, team2: {} };
    const key = teamKey(teamNumber);
    const player = match[key]?.[playerId] ?? {};
    return {
      ...current,
      [matchIndex]: {
        ...match,
        [key]: {
          ...(match[key] ?? {}),
          [playerId]: { ...player, hdc: value, hdcManual: true },
        },
      },
    };
  });
};

export const handleRemovePlayerFromMatch = (
  matchIndex: number,
  teamNumber: 1 | 2,
  playerId: string | number,
  _activePlayers: ScoreRecord,
  setActivePlayers: (update: (current: ScoreRecord) => ScoreRecord) => void,
  _playerScores: ScoreRecord,
  setPlayerScores: (update: (current: ScoreRecord) => ScoreRecord) => void,
  setSelectedPlayerDropdown: (
    update: (current: ScoreRecord) => ScoreRecord,
  ) => void,
) => {
  const key = teamKey(teamNumber);
  setActivePlayers((current) => ({
    ...current,
    [matchIndex]: {
      ...(current[matchIndex] ?? { team1: [], team2: [] }),
      [key]: (current[matchIndex]?.[key] ?? []).filter(
        (id: string | number) => String(id) !== String(playerId),
      ),
    },
  }));
  setPlayerScores((current) => {
    const match = { ...(current[matchIndex] ?? { team1: {}, team2: {} }) };
    const teamScores = { ...(match[key] ?? {}) };
    delete teamScores[playerId];
    return { ...current, [matchIndex]: { ...match, [key]: teamScores } };
  });
  setSelectedPlayerDropdown((current) => ({
    ...current,
    [matchIndex]: { ...(current[matchIndex] ?? {}), [teamNumber]: '' },
  }));
};

export const getScoreHandicapFromAverage = (
  average: number,
  gender: string | null | undefined,
  settings: Array<{
    average: number;
    men_handicap: number;
    women_handicap: number | null;
  }>,
  setupConfig: Record<string, unknown>,
): number => {
  const enabled =
    setupConfig.enable_handicap === true ||
    setupConfig.enable_handicap === 'true';
  if (!enabled || setupConfig.calculation_method === 'No handicap') return 0;
  const normalizedGender = String(gender ?? '').toLowerCase();
  if (normalizedGender !== 'male' && normalizedGender !== 'female') return 0;
  const maximum = Number(
    normalizedGender === 'female'
      ? setupConfig.ladies_maximum
      : setupConfig.men_maximum,
  );
  if (average >= 199) return 0;
  if (average <= 140) {
    return Number.isFinite(maximum) && maximum >= 0 ? maximum : 0;
  }
  const rule = settings
    .filter(
      (setting) =>
        Number.isFinite(Number(setting.average)) &&
        Number(setting.average) <= average,
    )
    .sort((a, b) => Number(b.average) - Number(a.average))[0];
  if (!rule) return 0;
  const value =
    normalizedGender === 'female' ? rule.women_handicap : rule.men_handicap;
  const handicap = Math.max(0, Number(value) || 0);
  return Number.isFinite(maximum) && maximum >= 0
    ? Math.min(handicap, maximum)
    : handicap;
};

export const calculatePlayerTotal = (
  scores: ScoreRecord,
  gamesPerWeek: number,
) =>
  Array.from(
    { length: gamesPerWeek },
    (_, index) => Number(scores[`game${index + 1}`]) || 0,
  ).reduce((total, score) => total + score, 0);

export const calculatePlayerTotalHdc = (
  scores: ScoreRecord,
  gamesPerWeek: number,
) =>
  calculatePlayerTotal(scores, gamesPerWeek) +
  (Number(scores.hdc) || 0) * gamesPerWeek;

export const calculateTeamColumnTotals = (
  players: any[],
  playerScores: ScoreRecord,
  matchIndex: number,
  teamNumber: 1 | 2,
  gamesPerWeek: number,
) => {
  const totals: ScoreRecord = { hdc: 0, total: 0 };
  for (let index = 0; index < gamesPerWeek; index += 1) {
    totals[`g${index + 1}`] = 0;
  }
  const key = teamKey(teamNumber);
  players.forEach((player) => {
    const score = playerScores?.[matchIndex]?.[key]?.[player.id] ?? player;
    totals.hdc += Number(score.hdc ?? player.previousHdc ?? 0) || 0;
    for (let index = 0; index < gamesPerWeek; index += 1) {
      const gameKey = `game${index + 1}`;
      totals[`g${index + 1}`] +=
        Number(score[gameKey] ?? score[`g${index + 1}`]) || 0;
    }
  });
  totals.total = Array.from(
    { length: gamesPerWeek },
    (_, index) => totals[`g${index + 1}`] + totals.hdc,
  ).reduce((total, score) => total + score, 0);
  return totals;
};

export const handleBlockChanged = (
  value: number,
  setBlockNumber: (value: number) => void,
  setWeekInScores: (value: string) => void,
  setScores: (value: any[]) => void,
  setActivePlayers: (value: ScoreRecord) => void,
) => {
  setBlockNumber(value);
  setWeekInScores('');
  setScores([]);
  setActivePlayers({});
};

export const handleWeekChanged = (
  value: string,
  setWeekInScores: (value: string) => void,
  setScores: (value: any[]) => void,
  setActivePlayers: (value: ScoreRecord) => void,
) => {
  setWeekInScores(value);
  setScores([]);
  setActivePlayers({});
};
