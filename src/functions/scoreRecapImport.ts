import { calculateMatchPoints } from './scores';
import {
  ParsedRecap,
  RecapTeam,
  RecapMatchMapping,
  RecapPlayer,
} from '../utils/type';
import { addMatchResults } from '../utils/api/add';
import { table } from '../utils/constants/db';
import { updateHelper } from '../utils/supabase/supabaseHelper';
import * as pdfjs from 'pdfjs-dist/webpack';

const normalizeName = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const parseNumber = (value: string | undefined) => {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, '').trim());
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : null;
};

const parsePoints = (value: string | undefined) => {
  if (!value) return null;
  const parsed = Number(value.replace(/,/g, '').trim());
  return Number.isFinite(parsed) && parsed >= 0
    ? Math.round(parsed * 100) / 100
    : null;
};

const groupTextLines = (items: any[]) => {
  const entries = items
    .filter((item) => typeof item.str === 'string' && item.str.trim())
    .map((item) => ({
      text: String(item.str).trim(),
      x: Number(item.transform?.[4] ?? 0),
      y: Number(item.transform?.[5] ?? 0),
    }))
    .sort((left, right) => right.y - left.y || left.x - right.x);
  const lines: Array<{ y: number; items: typeof entries }> = [];
  entries.forEach((entry) => {
    const line = lines.find(
      (candidate) => Math.abs(candidate.y - entry.y) < 1.5,
    );
    if (line) line.items.push(entry);
    else lines.push({ y: entry.y, items: [entry] });
  });
  return lines
    .map((line) => ({
      y: line.y,
      items: line.items.sort((left, right) => left.x - right.x),
      text: line.items
        .sort((left, right) => left.x - right.x)
        .map((item) => item.text)
        .join(' '),
    }))
    .sort((left, right) => right.y - left.y);
};

/** Reads the digital text in the league's printed recap PDF (not scanned images). */
export const parseScoreRecapPdf = async (file: File): Promise<ParsedRecap> => {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Choose a PDF score recap file.');
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await (pdfjs as any).getDocument({ data }).promise;
  const teams: RecapTeam[] = [];
  let date: string | null = null;
  let week: number | null = null;

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const lines = groupTextLines(content.items as any[]);
    let currentTeam: RecapTeam | null = null;

    for (const line of lines) {
      const dateMatch = line.text.match(
        /\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday),?\s+(.+?\d{4})\b/i,
      );
      if (dateMatch) date = dateMatch[1].trim();
      const weekMatch = line.text.match(/\bWeek\s+(\d+)\b/i);
      if (weekMatch) week = Number(weekMatch[1]);

      const laneItem = line.items.find((item) =>
        /^Lane\s+\d+$/i.test(item.text),
      );
      if (laneItem) {
        if (currentTeam) teams.push(currentTeam);
        const lane = Number(laneItem.text.match(/\d+/)?.[0]);
        const name = line.items
          .filter((item) => item.x > laneItem.x + 100)
          .map((item) => item.text)
          .join(' ')
          .trim();
        currentTeam = { lane, name, players: [], expectedPoints: null };
        continue;
      }
      if (!currentTeam) continue;

      if (/^Total Points\b/i.test(line.text)) {
        const totalPointsCell = line.items.find(
          (item) => item.x >= 460 && item.x < 520,
        );
        currentTeam.expectedPoints = parsePoints(totalPointsCell?.text);
        continue;
      }

      const positionItem = line.items.find(
        (item) => item.x < 66 && /^[1-4]$/.test(item.text),
      );
      if (!positionItem) continue;
      const nameParts = line.items
        .filter((item) => item.x >= 90 && item.x < 245)
        .map((item) => item.text);
      const name = nameParts.join(' ').trim();
      if (!name) continue;
      const getAt = (min: number, max: number) =>
        line.items.find((item) => item.x >= min && item.x < max)?.text;
      const handicap = parseNumber(getAt(65, 90)) ?? 0;
      const games = [
        parseNumber(getAt(245, 278)),
        parseNumber(getAt(278, 323)),
        parseNumber(getAt(323, 374)),
      ];
      if (games.some((score) => score === null)) continue;
      currentTeam.players.push({
        name,
        handicap,
        games: games as number[],
        lineId: `${normalizeName(currentTeam.name)}-${positionItem.text}-${teams.length}`,
      });
    }
    if (currentTeam) teams.push(currentTeam);
  }

  const validTeams = teams.filter((team) => team.name);
  if (!validTeams.length || !validTeams.some((team) => team.players.length)) {
    throw new Error(
      'No score rows were found. This looks like a scanned PDF or a different recap layout.',
    );
  }
  const duplicateTeam = validTeams.find(
    (team, index) =>
      validTeams.findIndex(
        (candidate) =>
          normalizeName(candidate.name) === normalizeName(team.name),
      ) !== index,
  );
  if (duplicateTeam) {
    throw new Error(`The recap contains ${duplicateTeam.name} more than once.`);
  }
  return { date, week, teams: validTeams };
};

const teamLabel = (team: any) =>
  String(team?.name ?? team?.team_name ?? '').trim();

/** Pairs recap team sheets with the scheduled matches selected in Scores. */
export const mapRecapTeamsToMatches = (
  recapTeams: RecapTeam[],
  scheduledMatches: any[],
): { mapped: RecapMatchMapping[]; unmatchedTeams: string[] } => {
  const recapByName = new Map(
    recapTeams.map((team) => [normalizeName(team.name), team]),
  );
  const mapped: RecapMatchMapping[] = [];
  const used = new Set<RecapTeam>();
  scheduledMatches.forEach((match, matchIndex) => {
    const team1 = recapByName.get(normalizeName(teamLabel(match.team1)));
    const team2 = recapByName.get(normalizeName(teamLabel(match.team2)));
    if (team1 && team2) {
      mapped.push({ matchIndex, match, team1, team2 });
      used.add(team1);
      used.add(team2);
    }
  });
  return {
    mapped,
    unmatchedTeams: recapTeams
      .filter((team) => !used.has(team))
      .map((team) => team.name),
  };
};

const normalizePlayerName = (name: string, teamName: string) => {
  const withoutTeamSuffix = name.replace(/\s*\([^)]*\)\s*$/, '');
  const withoutAbbreviation = withoutTeamSuffix.replace(/\s+[FM]$/i, '');
  return normalizeName(withoutAbbreviation || teamName);
};

export const suggestRecapPlayer = (recapPlayer: RecapPlayer, team: any) => {
  const roster = Array.isArray(team?.players) ? team.players : [];
  const recapNormalized = normalizePlayerName(
    recapPlayer.name,
    teamLabel(team),
  );
  const candidates = roster.filter((player: any) => {
    const playerName = String(player.name ?? player.player_name ?? '');
    const variants = [
      playerName,
      playerName.replace(/\s*\([^)]*\)\s*$/, ''),
      playerName.replace(/\s+[FM]$/i, ''),
    ];
    return variants.some(
      (variant) => normalizeName(variant) === recapNormalized,
    );
  });
  return candidates.length === 1 ? candidates[0] : null;
};

/** Calculates match point previews with the same rule function used by Scores. */
export const calculateRecapPointsPreview = (args: {
  entries: RecapMatchMapping[];
  playerIdsByLine: Record<string, string>;
  gamesPerWeek: number;
  config: Record<string, unknown>;
  pointsSource?: 'system' | 'recap';
}) => {
  const {
    entries,
    playerIdsByLine,
    gamesPerWeek,
    config,
    pointsSource = 'system',
  } = args;
  return entries.map((entry) => {
    const activePlayers: any = {
      [entry.matchIndex]: { team1: [], team2: [] },
    };
    const playerScores: any = {
      [entry.matchIndex]: { team1: {}, team2: {} },
    };
    (['team1', 'team2'] as const).forEach((side) => {
      const recapTeam = entry[side];
      if (normalizeName(recapTeam.name) === 'blind') return;
      recapTeam.players.forEach((line) => {
        const playerId = playerIdsByLine[line.lineId];
        if (!playerId) return;
        activePlayers[entry.matchIndex][side].push(playerId);
        playerScores[entry.matchIndex][side][playerId] = {
          hdc: String(line.handicap),
          ...Object.fromEntries(
            line.games.map((score, index) => [
              `game${index + 1}`,
              String(score),
            ]),
          ),
        };
      });
    });
    const matchForCalculation =
      pointsSource === 'recap'
        ? {
            ...entry.match,
            points_source: 'recap',
            recap_points: {
              team1: entry.team1.expectedPoints,
              team2: entry.team2.expectedPoints,
            },
          }
        : entry.match;
    return {
      entry,
      calculated: calculateMatchPoints({
        match: matchForCalculation,
        matchIndex: entry.matchIndex,
        gamesPerWeek,
        activePlayers,
        playerScores,
        config,
      }),
    };
  });
};

/** Saves parsed recap scores through the same validated path as manual score entry. */
export const saveImportedRecapMatch = async (args: {
  entry: RecapMatchMapping;
  playerIdsByTeam: {
    team1: Array<string | number>;
    team2: Array<string | number>;
  };
  leagueId: string | number;
  weekNumber: string | number;
  blockId: string | number;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  pointsSource: 'system' | 'recap';
}) => {
  const {
    entry,
    playerIdsByTeam,
    leagueId,
    weekNumber,
    blockId,
    gamesPerWeek,
    playersPerGame,
    blindScore,
    pointsSource,
  } = args;
  const activePlayers: any = {
    [entry.matchIndex]: {
      team1: playerIdsByTeam.team1,
      team2: playerIdsByTeam.team2,
    },
  };
  const playerScores: any = {
    [entry.matchIndex]: { team1: {}, team2: {} },
  };
  ([entry.team1, entry.team2] as RecapTeam[]).forEach(
    (recapTeam, sideIndex) => {
      const key = sideIndex === 0 ? 'team1' : 'team2';
      recapTeam.players.forEach((recapPlayer, playerIndex) => {
        const playerId = playerIdsByTeam[key][playerIndex];
        if (playerId === undefined || playerId === null) return;
        const scores = Object.fromEntries(
          recapPlayer.games.map((score, gameIndex) => [
            `game${gameIndex + 1}`,
            String(score),
          ]),
        );
        playerScores[entry.matchIndex][key][playerId] = {
          ...scores,
          hdc: String(recapPlayer.handicap),
        };
      });
    },
  );

  const saved = await addMatchResults(
    entry.matchIndex,
    entry.match,
    playerScores,
    () => {},
    async () => {},
    weekNumber,
    blockId,
    () => {},
    activePlayers,
    leagueId,
    gamesPerWeek,
    playersPerGame,
    blindScore,
    true,
    false,
  );
  if (!saved) return false;
  const update =
    pointsSource === 'recap'
      ? {
          points_source: 'recap',
          recap_points: {
            team1: entry.team1.expectedPoints,
            team2: entry.team2.expectedPoints,
          },
        }
      : { points_source: 'system', recap_points: null };
  const { error } = await updateHelper(table.timetable, update)
    .eq('id', entry.match.match_id)
    .eq('league_id', leagueId);
  if (error)
    throw new Error(
      `Scores were saved, but match points source could not be saved: ${error.message}`,
    );
  return true;
};
