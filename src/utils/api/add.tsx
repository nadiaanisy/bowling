import type { LaneAssignmentMatch } from '../type';
import {
  HandicapSetting,
  League,
  LeagueMember,
  LeagueTeam,
  NewUser,
} from '../interfaces';
import { recordTeamActivity } from './teamArchive';
import { table } from '../constants/db';
import { getScoreHandicapFromAverage } from '../../functions/scores';
import { catchError } from '../../functions/toasts';
import { getBowlerCategory } from '../../functions/players';
import { supabase } from '../supabase/supabaseClient';
import {
  deleteHelper,
  getHelper,
  insertHelper,
  updateHelper,
} from '../supabase/supabaseHelper';
import { errorToastStyle } from '../../functions/toast-styles';
import { toast } from 'sonner';

const normalizeName = (name: string): string => name.trim().toLocaleLowerCase();

const getLeagueRegistrationRules = async (leagueId: string | number) => {
  const { data, error } = await supabase
    .from(table.leagues)
    .select('number_of_teams, setup_config')
    .eq('id', leagueId)
    .maybeSingle();
  if (error)
    throw new Error(`Unable to load League Setup rules: ${error.message}`);
  return data as {
    number_of_teams?: number | null;
    setup_config?: Record<string, unknown> | null;
  } | null;
};

const validatePlayerRosterRules = (
  rules: Record<string, unknown> | null | undefined,
  type: 'regular' | 'substitute',
) => {
  if (type === 'substitute' && rules?.allow_substitutes !== true) {
    throw new Error('Substitute players are disabled in League Setup.');
  }
  const maximum = Number(rules?.max_roster_size);
  return Number.isSafeInteger(maximum) && maximum > 0 ? maximum : null;
};

const validatePlayerBowlerRules = async (
  profile: {
    average: number | null;
    gender: string | null;
    bowlerCategory?: 'graded' | 'open';
  },
  setupConfig: Record<string, unknown> | null | undefined,
  existingPlayers: Array<{
    average?: number | null;
    bowler_category?: 'graded' | 'open' | null;
    archived_at?: string | null;
  }>,
) => {
  if (
    profile.average !== null &&
    (!Number.isSafeInteger(profile.average) || profile.average < 0)
  ) {
    throw new Error(
      'Average must be a whole number greater than or equal to 0.',
    );
  }
  if (profile.gender && !['male', 'female'].includes(profile.gender)) {
    throw new Error('Choose Male or Female for player gender.');
  }

  const config = setupConfig ?? {};
  // An average is optional at registration; it can be filled from game results later.
  const category =
    profile.bowlerCategory ?? getBowlerCategory(profile.average, config);
  if (category !== 'open') return;
  if (config.allow_open_bowlers !== true) {
    throw new Error('Open Bowlers are disabled in League Setup.');
  }
  const maximumOpen = Number(config.open_bowlers_max);
  if (!Number.isSafeInteger(maximumOpen) || maximumOpen < 0) return;

  const threshold = Number(config.open_average_threshold);
  const openCount = existingPlayers.filter(
    (player) =>
      !player.archived_at &&
      (player.bowler_category === 'open' ||
        (player.bowler_category == null &&
          Number.isFinite(threshold) &&
          threshold > 0 &&
          player.average != null &&
          Number(player.average) >= threshold)),
  ).length;
  if (openCount >= maximumOpen) {
    throw new Error(
      `This team has reached the limit of ${maximumOpen} Open Bowlers.`,
    );
  }
};

/* Creates a new user account and handles duplicate usernames and errors. */
export const addUser = async (
  name: string,
  username: string,
  password: string,
): Promise<NewUser | null> => {
  try {
    const { data, error } = await supabase.functions.invoke(
      'signup-with-username',
      {
        body: {
          name: name.trim(),
          username: username.trim(),
          password,
        },
      },
    );

    if (error || !data?.profile) {
      const message =
        data?.error ?? error?.message ?? 'Unable to create account.';

      toast.error(message, errorToastStyle);
      return null;
    }

    return data.profile as NewUser;
  } catch (err) {
    catchError('Signup failed: ', err);
    toast.error(
      'Unable to create account right now. Please try again.',
      errorToastStyle,
    );
    return null;
  }
};

/* Creates the specified number of blocks for a league. */
export const addBlockForLeague = async (
  leagueId: string | number,
  count: number,
): Promise<boolean | null> => {
  try {
    const blocks = Array.from({ length: count }, (_, index) => ({
      league_id: leagueId,
      number: index + 1,
    }));

    const { error } = await insertHelper(table.blocks, blocks);

    if (error) {
      toast.error(
        'Error inserting league blocks: ' + error.message,
        errorToastStyle,
      );
      return false;
    }

    return true;
  } catch (err) {
    catchError('Error inserting league blocks: ', err);
    return null;
  }
};

/* Sets up a league and its blocks atomically through a Supabase RPC call. */
export const setupLeagueAtomic = async (
  leagueId: string | number,
  blockCount: number,
  gamesPerWeek: number,
  playersPerGame: number,
  startingLane: number,
  totalLanes: number,
): Promise<string> => {
  const { data, error } = await supabase.rpc('setup_league_atomic_typed', {
    p_league_id: Number(leagueId),
    p_block_count: blockCount,
    p_games_per_week: gamesPerWeek,
    p_players_per_game: playersPerGame,
    p_starting_lane: startingLane,
    p_total_lanes: totalLanes,
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    throw new Error('League setup returned no timestamp.');
  }

  return data;
};

/* Creates a new league and returns its details. */
export const addLeague = async (
  name: string,
  userId: string | number,
): Promise<League | null> => {
  try {
    const createdAt = new Date().toISOString();
    const { data, error } = await insertHelper(table.leagues, {
      name,
      user_id: userId,
      created_at: createdAt,
    })
      .select('id, name, user_id, created_at, updated_at')
      .single();

    if (error) {
      toast.error('Error creating league: ' + error.message, errorToastStyle);
      return null;
    }

    return data as unknown as League;
  } catch (err) {
    catchError('Error creating league: ', err);
    return null;
  }
};

/* Adds a single handicap setting for a league. */
export const addHandicapSetting = async (
  leagueId: string | number,
  average: number,
  menHandicap: number,
  womenHandicap: number | null,
): Promise<HandicapSetting> => {
  if (!Number.isFinite(average) || average < 0) {
    throw new Error('Average must be a valid non-negative number.');
  }

  const { data: duplicate, error: duplicateError } = await getHelper(
    table.handicapSettings,
    'id',
  )
    .eq('league_id', leagueId)
    .eq('average', average)
    .maybeSingle();
  if (duplicateError) {
    throw new Error(
      `Unable to check for duplicate average: ${duplicateError.message}`,
    );
  }
  if (duplicate) {
    throw new Error(`AVG ${average} already exists in this league.`);
  }

  if (!Number.isInteger(menHandicap) || menHandicap < 0) {
    throw new Error("Men's handicap must be a non-negative whole number.");
  }

  if (
    womenHandicap !== null &&
    (!Number.isInteger(womenHandicap) || womenHandicap < 0)
  ) {
    throw new Error("Women's handicap must be a non-negative whole number.");
  }

  const now = new Date().toISOString();

  const { data, error } = await insertHelper(table.handicapSettings, {
    league_id: leagueId,
    average,
    men_handicap: menHandicap,
    women_handicap: womenHandicap,
    created_at: now,
    updated_at: now,
  })
    .select(
      'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
    )
    .single();

  if (error) {
    throw new Error(`Unable to add handicap: ${error.message}`);
  }

  if (!data) {
    throw new Error('Handicap insert returned no data.');
  }

  return data as unknown as HandicapSetting;
};

/* Adds multiple handicap settings for a league. */
export const addHandicapSettings = async (
  leagueId: string | number,
  settings: Array<{
    average: number;
    men_handicap: number;
    women_handicap: number | null;
  }>,
): Promise<HandicapSetting[]> => {
  if (settings.length === 0) return [];

  const invalid = settings.some(
    (setting) =>
      !Number.isFinite(setting.average) ||
      setting.average < 0 ||
      !Number.isInteger(setting.men_handicap) ||
      setting.men_handicap < 0 ||
      (setting.women_handicap !== null &&
        (!Number.isInteger(setting.women_handicap) ||
          setting.women_handicap < 0)),
  );

  if (invalid) {
    throw new Error(
      'Averages must be non-negative numbers; handicaps must be non-negative whole numbers.',
    );
  }

  const requestedAverages = settings.map((setting) => setting.average);
  if (new Set(requestedAverages).size !== requestedAverages.length) {
    throw new Error('The import contains duplicate averages.');
  }
  const { data: duplicates, error: duplicateError } = await getHelper(
    table.handicapSettings,
    'average',
  )
    .eq('league_id', leagueId)
    .in('average', requestedAverages);
  if (duplicateError) {
    throw new Error(
      `Unable to check for duplicate averages: ${duplicateError.message}`,
    );
  }
  const duplicateRows = (duplicates ?? []) as unknown as Array<{
    average: number;
  }>;
  if (duplicateRows.length) {
    throw new Error(
      `AVG ${duplicateRows.map((row) => row.average).join(', ')} already exists in this league.`,
    );
  }

  const now = new Date().toISOString();

  const rows = settings.map((setting) => ({
    league_id: leagueId,
    average: setting.average,
    men_handicap: setting.men_handicap,
    women_handicap: setting.women_handicap,
    created_at: now,
    updated_at: now,
  }));

  const { data, error } = await insertHelper(
    table.handicapSettings,
    rows,
  ).select(
    'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
  );

  if (error) {
    throw new Error(`Unable to add handicap rules: ${error.message}`);
  }

  if (!data || data.length !== settings.length) {
    throw new Error(
      'The number of inserted handicap rules did not match the requested count.',
    );
  }

  return data as unknown as HandicapSetting[];
};

/* Adds a player to a team within a league. */
export const addPlayerToTeam = async (
  name: string,
  teamId: string | number,
  leagueId: string | number,
  type: 'regular' | 'substitute' = 'regular',
  profile: {
    average?: number | null;
    gender?: string | null;
    bowlerCategory?: 'graded' | 'open';
  } = {},
): Promise<LeagueMember | null> => {
  try {
    const trimmedName = name.trim().toLocaleUpperCase();

    if (!trimmedName) {
      toast.error('Please enter a player name.', errorToastStyle);
      return null;
    }

    const leagueRules = await getLeagueRegistrationRules(leagueId);
    const maxRosterSize = validatePlayerRosterRules(
      leagueRules?.setup_config,
      type,
    );

    const { data: team, error: teamError } = await supabase
      .from(table.teams)
      .select('id')
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .maybeSingle();

    if (teamError || !team) {
      toast.error(
        'The selected team does not belong to this league.',
        errorToastStyle,
      );
      return null;
    }

    const { data: existingPlayers, error: playersError } = await supabase
      .from(table.players)
      .select('name, average, bowler_category, archived_at')
      .eq('team_id', teamId)
      .eq('league_id', leagueId);

    if (playersError) {
      toast.error(
        'Unable to check existing player names: ' + playersError.message,
        errorToastStyle,
      );
      return null;
    }

    const playerProfile = {
      average: profile.average ?? 0,
      gender: profile.gender ?? null,
      bowlerCategory: profile.bowlerCategory ?? 'graded',
    };
    await validatePlayerBowlerRules(
      playerProfile,
      leagueRules?.setup_config,
      existingPlayers ?? [],
    );

    const activePlayerCount = (existingPlayers ?? []).filter(
      (player) => !player.archived_at,
    ).length;
    if (maxRosterSize !== null && activePlayerCount >= maxRosterSize) {
      toast.error(
        `This team has reached the maximum roster size of ${maxRosterSize}.`,
        errorToastStyle,
      );
      return null;
    }

    if (
      (existingPlayers ?? []).some(
        (player) =>
          normalizeName(player.name ?? '') === normalizeName(trimmedName),
      )
    ) {
      toast.error(
        'A player with this name already exists in the team.',
        errorToastStyle,
      );
      return null;
    }

    const createdAt = new Date().toISOString();

    const { data, error } = await insertHelper(table.players, {
      name: trimmedName,
      team_id: teamId,
      league_id: leagueId,
      type,
      average: playerProfile.average,
      games: 0,
      gender: playerProfile.gender,
      bowler_category: playerProfile.bowlerCategory,
      status: 'active',
      created_at: createdAt,
      updated_at: createdAt,
    })
      .select(
        'id, name, team_id, league_id, type, status, average, games, gender, bowler_category, notes, position, created_at, updated_at, archived_at',
      )
      .single();

    if (error) {
      toast.error('Error creating player: ' + error.message, errorToastStyle);
      return null;
    }

    const createdPlayer = data as unknown as LeagueMember;
    await recordTeamActivity(leagueId, teamId, 'player.created', {
      player_id: createdPlayer.id,
      player_name: createdPlayer.name,
      player_type: type,
      average: playerProfile.average,
      gender: playerProfile.gender,
    });
    return createdPlayer;
  } catch (err) {
    catchError('Error creating player: ', err);
    return null;
  }
};

/* Adds multiple players to a team within a league. */
export const addPlayersToTeam = async (
  names: Array<
    | string
    | {
        name: string;
        average?: number | null;
        gender?: string | null;
        bowlerCategory?: 'graded' | 'open';
      }
  >,
  teamId: string | number,
  leagueId: string | number,
  type: 'regular' | 'substitute' = 'regular',
): Promise<LeagueMember[]> => {
  try {
    const uniqueNames = new Map<
      string,
      {
        name: string;
        average: number | null;
        gender: string | null;
        bowlerCategory: 'graded' | 'open';
      }
    >();

    for (const rawPlayer of names) {
      const player =
        typeof rawPlayer === 'string' ? { name: rawPlayer } : rawPlayer;
      const name = player.name.trim().toLocaleUpperCase();
      if (!name) continue;

      const key = normalizeName(name);
      if (!uniqueNames.has(key))
        uniqueNames.set(key, {
          name,
          average: player.average ?? 0,
          gender: player.gender ?? null,
          bowlerCategory: player.bowlerCategory ?? 'graded',
        });
    }

    if (uniqueNames.size === 0) {
      toast.error('Enter at least one player name.', errorToastStyle);
      return [];
    }

    const leagueRules = await getLeagueRegistrationRules(leagueId);
    const maxRosterSize = validatePlayerRosterRules(
      leagueRules?.setup_config,
      type,
    );

    const { data: team, error: teamError } = await supabase
      .from(table.teams)
      .select('id')
      .eq('id', teamId)
      .eq('league_id', leagueId)
      .maybeSingle();

    if (teamError || !team) {
      toast.error(
        'The selected team does not belong to this league.',
        errorToastStyle,
      );
      return [];
    }

    const { data: existingPlayers, error: playersError } = await supabase
      .from(table.players)
      .select('name, average, bowler_category, archived_at')
      .eq('team_id', teamId)
      .eq('league_id', leagueId);

    if (playersError) {
      toast.error(
        'Unable to check existing player names: ' + playersError.message,
        errorToastStyle,
      );
      return [];
    }

    for (const inputPlayer of Array.from(uniqueNames.values())) {
      await validatePlayerBowlerRules(
        inputPlayer,
        leagueRules?.setup_config,
        existingPlayers ?? [],
      );
    }

    const existingNames = new Set(
      (existingPlayers ?? []).map((player) => normalizeName(player.name ?? '')),
    );

    const namesToInsert = Array.from(uniqueNames.entries())
      .filter(([key]) => !existingNames.has(key))
      .map(([, player]) => player);

    const setupConfig = leagueRules?.setup_config ?? {};
    const threshold = Number(setupConfig.open_average_threshold);
    const maximumOpen = Number(setupConfig.open_bowlers_max);
    if (Number.isSafeInteger(maximumOpen) && maximumOpen >= 0) {
      const existingOpenCount = (existingPlayers ?? []).filter(
        (player) =>
          !player.archived_at &&
          (player.bowler_category === 'open' ||
            (player.bowler_category == null &&
              Number.isFinite(threshold) &&
              threshold > 0 &&
              player.average != null &&
              Number(player.average) >= threshold)),
      ).length;
      const newOpenCount = namesToInsert.filter(
        (player) => player.bowlerCategory === 'open',
      ).length;
      if (existingOpenCount + newOpenCount > maximumOpen) {
        toast.error(
          `Only ${Math.max(0, maximumOpen - existingOpenCount)} Open Bowler slot(s) remain for this team.`,
          errorToastStyle,
        );
        return [];
      }
    }

    const activePlayerCount = (existingPlayers ?? []).filter(
      (player) => !player.archived_at,
    ).length;
    if (
      maxRosterSize !== null &&
      activePlayerCount + namesToInsert.length > maxRosterSize
    ) {
      const remaining = Math.max(0, maxRosterSize - activePlayerCount);
      toast.error(
        `Only ${remaining} roster slot(s) remain for this team.`,
        errorToastStyle,
      );
      return [];
    }

    if (namesToInsert.length === 0) {
      toast.error(
        'All entered player names already exist in this team.',
        errorToastStyle,
      );
      return [];
    }

    const createdAt = new Date().toISOString();

    const players = namesToInsert.map((player) => ({
      name: player.name,
      team_id: teamId,
      league_id: leagueId,
      type,
      average: player.average ?? 0,
      games: 0,
      gender: player.gender,
      bowler_category: player.bowlerCategory,
      status: 'active',
      created_at: createdAt,
      updated_at: createdAt,
    }));

    const { data, error } = await insertHelper(table.players, players).select(
      'id, name, team_id, league_id, type, status, average, games, gender, bowler_category, notes, position, created_at, updated_at, archived_at',
    );

    if (error) {
      toast.error('Error creating players: ' + error.message, errorToastStyle);
      return [];
    }

    const createdPlayers = (data ?? []) as unknown as LeagueMember[];
    await Promise.all(
      createdPlayers.map((player) =>
        recordTeamActivity(leagueId, teamId, 'player.created', {
          player_id: player.id,
          player_name: player.name,
          player_type: type,
          average: player.average ?? null,
          gender: player.gender ?? null,
        }),
      ),
    );
    return createdPlayers;
  } catch (err) {
    catchError('Error creating players: ', err);
    return [];
  }
};

/** Saves a head-to-head match's player and per-game scores. */
export const addMatchResults = async (
  matchIndex: number,
  match: any,
  playerScores: any,
  _setPlayerScores: any,
  reloadMatchData: (
    week: string | number,
    blockId: string | number,
  ) => Promise<void>,
  weekNumber: string | number,
  blockId: string | number,
  setIsLoading: (loading: boolean) => void,
  activePlayers: any,
  leagueId: string | number | null,
  gamesPerWeek: number,
  playersPerGame = 1,
  blindScore = 0,
  preserveLineupOrder = false,
  showSuccessToast = true,
  pointTotals?: { team1: number; team2: number },
  scoreSaveOptions?: {
    saveSides: Array<'team1' | 'team2'>;
    savedSidesAfter: Array<'team1' | 'team2'>;
    savedPoints: { team1: number; team2: number };
    savedPlayerPoints: {
      team1: Record<string, number>;
      team2: Record<string, number>;
    };
  },
): Promise<boolean> => {
  if (!leagueId || !match?.match_id || !blockId) return false;
  setIsLoading(true);

  try {
    const { data: leagueConfig, error: configError } = await supabase
      .from(table.leagues)
      .select('setup_config')
      .eq('id', leagueId)
      .maybeSingle();
    if (configError)
      throw new Error(`Unable to read score rules: ${configError.message}`);
    const setup = (leagueConfig?.setup_config ?? {}) as Record<string, unknown>;
    const handicapEnabled =
      (setup.enable_handicap === true || setup.enable_handicap === 'true') &&
      setup.calculation_method !== 'No handicap';
    const selectedPlayerIds = Array.from(
      new Set(
        ([1, 2] as const)
          .flatMap(
            (teamNumber) =>
              activePlayers?.[matchIndex]?.[`team${teamNumber}`] ?? [],
          )
          .map(String),
      ),
    );
    const [
      { data: priorScoreRows, error: priorScoreError },
      { data: scoreHandicapRules, error: scoreHandicapRulesError },
    ] = selectedPlayerIds.length
      ? await Promise.all([
          getHelper(table.weeklyScore, 'player_id, week_number')
            .eq('league_id', leagueId)
            .in('player_id', selectedPlayerIds),
          getHelper(
            table.handicapSettings,
            'average, men_handicap, women_handicap',
          )
            .eq('league_id', leagueId)
            .order('average', { ascending: true }),
        ])
      : [
          { data: [], error: null },
          { data: [], error: null },
        ];
    if (priorScoreError || scoreHandicapRulesError)
      throw new Error(
        `Unable to load player handicap history: ${(priorScoreError ?? scoreHandicapRulesError)?.message}`,
      );
    const priorScores = (priorScoreRows ?? []) as unknown as Array<{
      player_id: string | number;
      week_number: string | number;
    }>;

    const rows: Array<
      Record<string, any> & {
        teamId: string;
        playerKey: string;
        _gameScores: number[];
        _rankAverage: number;
      }
    > = [];
    for (const teamNumber of [1, 2] as const) {
      const team = match[`team${teamNumber}`];
      const teamId = String(team?.id ?? '');
      const isBlind =
        String(team?.name ?? '')
          .trim()
          .toLowerCase() === 'blind';
      if (!teamId) throw new Error('A scheduled team is missing its team ID.');

      if (isBlind) {
        for (
          let orderIndex = 1;
          orderIndex <= playersPerGame;
          orderIndex += 1
        ) {
          const playerGames = Array.from({ length: gamesPerWeek }, () =>
            Math.max(0, Math.round(Number(blindScore) || 0)),
          );
          rows.push({
            match_id: match.match_id,
            player_id: null,
            week_number: String(weekNumber),
            scratch: playerGames.reduce((sum, score) => sum + score, 0),
            hdc: 0,
            total_hdc: playerGames.reduce((sum, score) => sum + score, 0),
            avg: playerGames.length
              ? playerGames.reduce((sum, score) => sum + score, 0) /
                playerGames.length
              : 0,
            team_id: team.id,
            league_id: leagueId,
            order_index: orderIndex,
            games: Object.fromEntries(
              playerGames.map((score, index) => [`g${index + 1}`, score]),
            ),
            teamId,
            playerKey: `blind-${orderIndex}`,
            _gameScores: playerGames,
            _rankAverage: 0,
          });
        }
        continue;
      }

      const selectedIds: Array<string | number> =
        activePlayers?.[matchIndex]?.[`team${teamNumber}`] ?? [];
      if (!selectedIds.length)
        throw new Error(`${team.name} must have at least one player selected.`);
      for (
        let orderIndex = 0;
        orderIndex < selectedIds.length;
        orderIndex += 1
      ) {
        const playerId = selectedIds[orderIndex];
        const player = (team.rosterPlayers ?? team.players ?? []).find(
          (entry: any) => String(entry.id) === String(playerId),
        );
        if (!player)
          throw new Error(
            `Could not find a selected player on ${team.name}. Refresh the match and try again.`,
          );
        const score =
          playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[playerId] ?? {};
        const playerGames = Array.from(
          { length: gamesPerWeek },
          (_, gameIndex) => {
            const raw = score[`game${gameIndex + 1}`];
            if (
              raw === '' ||
              raw === undefined ||
              raw === null ||
              !/^\d+$/.test(String(raw)) ||
              Number(raw) > 300
            ) {
              throw new Error(
                `Enter a whole-number score from 0 to 300 for ${player.name}, Game ${gameIndex + 1}.`,
              );
            }
            return Number(raw);
          },
        );
        const hdcRaw =
          score.hdc === undefined || score.hdc === null || score.hdc === ''
            ? String(player.previousHdc ?? 0)
            : String(score.hdc);
        if (!/^\d+$/.test(String(hdcRaw)) || Number(hdcRaw) < 0) {
          throw new Error(
            `Enter a valid non-negative handicap for ${player.name}.`,
          );
        }
        const configuredMax =
          String(player.gender ?? '').toLowerCase() === 'female'
            ? Number(setup.ladies_maximum ?? 0)
            : Number(setup.men_maximum ?? 0);
        let hdc = handicapEnabled ? Number(hdcRaw) : 0;
        const hasEarlierScores = priorScores.some(
          (historyRow) =>
            String(historyRow.player_id) === String(player.id) &&
            Number(historyRow.week_number) < Number(weekNumber),
        );
        if (handicapEnabled && !hasEarlierScores && !score.hdcManual) {
          const firstSessionAverage = Number(
            (
              playerGames.reduce((sum, value) => sum + value, 0) /
              playerGames.length
            ).toFixed(2),
          );
          hdc = getScoreHandicapFromAverage(
            firstSessionAverage,
            player.gender,
            (scoreHandicapRules ?? []) as unknown as HandicapSetting[],
            setup,
          );
        }
        if (!handicapEnabled && hdc !== 0) {
          throw new Error(
            'Handicap is disabled in League Setup. Set each player handicap to 0.',
          );
        }
        if (
          handicapEnabled &&
          Number.isFinite(configuredMax) &&
          hdc > configuredMax
        ) {
          throw new Error(
            `${player.name}'s handicap exceeds the configured maximum of ${configuredMax}.`,
          );
        }
        const scratch = playerGames.reduce((sum, value) => sum + value, 0);
        rows.push({
          match_id: match.match_id,
          player_id: player.id,
          week_number: String(weekNumber),
          scratch,
          hdc,
          total_hdc: scratch + hdc * gamesPerWeek,
          avg: player.avg ?? null,
          team_id: team.id,
          league_id: leagueId,
          order_index: orderIndex + 1,
          games: Object.fromEntries(
            playerGames.map((value, index) => [`g${index + 1}`, value]),
          ),
          teamId,
          playerKey: String(player.id),
          _gameScores: playerGames,
          _rankAverage: (() => {
            const historyGames =
              Number(player.historyGames ?? player.games ?? 0) || 0;
            const historyScratch =
              player.historyScratch !== undefined
                ? Number(player.historyScratch) || 0
                : (Number(player.avg ?? player.average) || 0) * historyGames;
            // Returning players rank by the average they brought into this
            // session. A first-time player has no prior average, so rank them
            // using the average from the just-entered games.
            if (historyGames > 0) {
              return Number((historyScratch / historyGames).toFixed(2));
            }
            return Number((scratch / playerGames.length).toFixed(2));
          })(),
        });
      }
    }

    if (!preserveLineupOrder) {
      // Explicitly dragged lineups define the user's H2H pairings. Otherwise
      // auto-rank by handicap and then the lower calculated average.
      for (const teamId of Array.from(new Set(rows.map((row) => row.teamId)))) {
        const manualTeamOrder = ([1, 2] as const).some(
          (teamNumber) =>
            String(match[`team${teamNumber}`]?.id) === teamId &&
            activePlayers?.[matchIndex]?.[`team${teamNumber}ManualOrder`],
        );
        if (manualTeamOrder) continue;
        rows
          .filter((row) => row.teamId === teamId)
          .sort(
            (left, right) =>
              Number(right.hdc) - Number(left.hdc) ||
              left._rankAverage - right._rankAverage,
          )
          .forEach((row, index) => {
            row.order_index = index + 1;
          });
      }
    }

    const sidesToPersist = scoreSaveOptions?.saveSides ?? ['team1', 'team2'];
    const teamIdsToPersist = new Set(
      sidesToPersist.map((side) => String(match[side]?.id)),
    );
    const rowsToPersist = rows.filter((row) =>
      teamIdsToPersist.has(String(row.team_id)),
    );

    const { data: existing, error: existingError } = await getHelper(
      table.weeklyScore,
      'id, team_id, player_id, order_index',
    )
      .eq('match_id', match.match_id)
      .eq('league_id', leagueId);
    if (existingError)
      throw new Error(
        `Unable to check existing scores: ${existingError.message}`,
      );

    const existingRows = (existing ?? []) as Array<Record<string, any>>;
    const rowKey = (row: Record<string, any>) =>
      `${row.team_id}:${row.player_id ?? `blind-${row.order_index ?? 1}`}`;
    const desiredKeys = new Set(
      rowsToPersist.map(
        (row) =>
          `${row.team_id}:${row.player_id ?? `blind-${row.order_index}`}`,
      ),
    );
    const staleIds = existingRows
      .filter(
        (row) =>
          teamIdsToPersist.has(String(row.team_id)) &&
          !desiredKeys.has(rowKey(row)),
      )
      .map((row) => row.id);
    if (staleIds.length) {
      const { error: childDeleteError } = await deleteHelper(
        table.gameScore,
      ).in('weekly_score_id', staleIds);
      if (childDeleteError)
        throw new Error(
          `Unable to replace previous game scores: ${childDeleteError.message}`,
        );
      const { error: parentDeleteError } = await deleteHelper(
        table.weeklyScore,
      ).in('id', staleIds);
      if (parentDeleteError)
        throw new Error(
          `Unable to replace previous weekly scores: ${parentDeleteError.message}`,
        );
    }

    for (const row of rowsToPersist) {
      const {
        teamId: _teamId,
        playerKey: _playerKey,
        _gameScores,
        _rankAverage,
        ...weeklyRow
      } = row;
      const existingRow = existingRows.find(
        (candidate) =>
          rowKey(candidate) ===
          `${row.team_id}:${row.player_id ?? `blind-${row.order_index}`}`,
      );
      let weeklyScoreId: string | number;
      if (existingRow) {
        const { data, error } = await updateHelper(table.weeklyScore, {
          ...weeklyRow,
          updated_at: new Date().toISOString(),
        })
          .eq('id', existingRow.id)
          .select('id')
          .single();
        if (error || !data)
          throw new Error(
            `Unable to update weekly score: ${error?.message ?? 'No score row returned.'}`,
          );
        weeklyScoreId = data.id;
        const { error: deleteError } = await deleteHelper(table.gameScore).eq(
          'weekly_score_id',
          weeklyScoreId,
        );
        if (deleteError)
          throw new Error(
            `Unable to replace game scores: ${deleteError.message}`,
          );
      } else {
        const { data, error } = await insertHelper(table.weeklyScore, {
          ...weeklyRow,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
          .select('id')
          .single();
        if (error || !data)
          throw new Error(
            `Unable to save weekly score: ${error?.message ?? 'No score row returned.'}`,
          );
        weeklyScoreId = data.id;
      }
      const gameRows = (_gameScores as number[]).map((score, index) => ({
        weekly_score_id: weeklyScoreId,
        game_number: index + 1,
        score,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
      const { error: gameInsertError } = await insertHelper(
        table.gameScore,
        gameRows,
      );
      if (gameInsertError)
        throw new Error(
          `Unable to save game scores: ${gameInsertError.message}`,
        );
    }

    const affectedPlayerIds = Array.from(
      new Set(
        [
          ...rowsToPersist.map((row) => row.player_id),
          ...existingRows
            .filter((row) =>
              staleIds.some((id) => String(id) === String(row.id)),
            )
            .map((row) => row.player_id),
        ]
          .filter(
            (id): id is string | number => id !== null && id !== undefined,
          )
          .map(String),
      ),
    );
    if (affectedPlayerIds.length) {
      const { data: playerWeeklyRows, error: playerWeeklyError } =
        await getHelper(
          table.weeklyScore,
          'id, player_id, match_id, week_number, created_at, games',
        )
          .eq('league_id', leagueId)
          .in('player_id', affectedPlayerIds);
      if (playerWeeklyError)
        throw new Error(
          `Unable to load player game history: ${playerWeeklyError.message}`,
        );
      const weeklyRows = (playerWeeklyRows ?? []) as unknown as Array<{
        id: string | number;
        player_id: string | number;
        match_id: string | number;
        week_number: string | number;
        created_at: string;
        games: Record<string, unknown> | string | null;
      }>;
      const weeklyIds = weeklyRows.map((row) => row.id);
      if (weeklyIds.length) {
        const [
          { data: handicapRules, error: handicapRulesError },
          { data: playerDetails, error: playerDetailsError },
        ] = await Promise.all([
          getHelper(
            table.handicapSettings,
            'average, men_handicap, women_handicap',
          )
            .eq('league_id', leagueId)
            .order('average', { ascending: true }),
          getHelper(table.players, 'id, gender')
            .eq('league_id', leagueId)
            .in('id', affectedPlayerIds),
        ]);
        if (handicapRulesError || playerDetailsError)
          throw new Error(
            `Unable to calculate next-week handicaps: ${(handicapRulesError ?? playerDetailsError)?.message}`,
          );
        const playerInfoById = new Map(
          (
            (playerDetails ?? []) as unknown as Array<{
              id: string | number;
              gender: string | null;
            }>
          ).map((player) => [String(player.id), player]),
        );
        const { data: gameRows, error: gameRowsError } = await getHelper(
          table.gameScore,
          'weekly_score_id, game_number, score',
        ).in('weekly_score_id', weeklyIds);
        if (gameRowsError)
          throw new Error(
            `Unable to calculate player averages: ${gameRowsError.message}`,
          );
        const gameValuesByWeeklyId = new Map<string, Map<number, number>>();
        // Seed from weekly_scores.games, then let normalized game_scores rows
        // override matching game numbers. This also repairs partial legacy
        // child rows without double-counting their snapshot values.
        for (const weeklyRow of weeklyRows) {
          const key = String(weeklyRow.id);
          if (!weeklyRow.games) continue;
          try {
            const gameValues =
              typeof weeklyRow.games === 'string'
                ? (JSON.parse(weeklyRow.games) as Record<string, unknown>)
                : weeklyRow.games;
            const games = new Map<number, number>();
            Object.entries(gameValues).forEach(([gameKey, score]) => {
              if (/^g\d+$/.test(gameKey) && score != null) {
                games.set(Number(gameKey.slice(1)), Number(score) || 0);
              }
            });
            if (games.size) gameValuesByWeeklyId.set(key, games);
          } catch {
            // Keep the row as zero games if its legacy JSON is malformed.
          }
        }
        for (const gameRow of (gameRows ?? []) as unknown as Array<{
          weekly_score_id: string | number;
          game_number: number;
          score: number;
        }>) {
          const key = String(gameRow.weekly_score_id);
          const games =
            gameValuesByWeeklyId.get(key) ?? new Map<number, number>();
          games.set(Number(gameRow.game_number), Number(gameRow.score) || 0);
          gameValuesByWeeklyId.set(key, games);
        }
        const gamesByWeeklyId = new Map(
          Array.from(gameValuesByWeeklyId, ([id, games]) => [
            id,
            Array.from(games.entries())
              .sort(([left], [right]) => left - right)
              .map(([, score]) => score),
          ]),
        );
        for (const playerId of affectedPlayerIds) {
          const playerRows = weeklyRows
            .filter((row) => String(row.player_id) === String(playerId))
            .sort(
              (left, right) =>
                Number(left.week_number) - Number(right.week_number) ||
                new Date(left.created_at).getTime() -
                  new Date(right.created_at).getTime(),
            );
          if (!playerRows.length) {
            const { error: emptyPlayerUpdateError } = await updateHelper(
              table.players,
              {
                average: 0,
                games: 0,
                next_handicap: 0,
                updated_at: new Date().toISOString(),
              },
            )
              .eq('id', playerId)
              .eq('league_id', leagueId);
            if (emptyPlayerUpdateError)
              throw new Error(
                `Unable to clear player stats after score replacement: ${emptyPlayerUpdateError.message}`,
              );
            continue;
          }
          const gender = playerInfoById.get(String(playerId))?.gender;
          let cumulativePins = 0;
          let cumulativeGames = 0;
          let lastAverage = 0;
          let lastNextHandicap = 0;
          for (let start = 0; start < playerRows.length;) {
            const currentWeek = Number(playerRows[start].week_number);
            let end = start + 1;
            while (
              end < playerRows.length &&
              Number(playerRows[end].week_number) === currentWeek
            ) {
              end += 1;
            }
            const weekRows = playerRows.slice(start, end);
            for (const weeklyRow of weekRows) {
              const games = gamesByWeeklyId.get(String(weeklyRow.id)) ?? [];
              cumulativePins += games.reduce((sum, score) => sum + score, 0);
              cumulativeGames += games.length;
            }
            if (cumulativeGames > 0) {
              lastAverage = Number(
                (cumulativePins / cumulativeGames).toFixed(2),
              );
              lastNextHandicap = getScoreHandicapFromAverage(
                lastAverage,
                gender,
                (handicapRules ?? []) as unknown as HandicapSetting[],
                setup,
              );
              // Each week's row records the handicap that becomes available
              // for the following week; the hdc column stays as-played.
              const { error: nextWeeklyError } = await updateHelper(
                table.weeklyScore,
                { next_handicap: lastNextHandicap, avg: lastAverage },
              ).in(
                'id',
                weekRows.map((row) => row.id),
              );
              if (nextWeeklyError)
                throw new Error(
                  `Unable to save next-week handicap: ${nextWeeklyError.message}`,
                );
            }
            start = end;
          }
          if (cumulativeGames === 0) {
            const { error: emptyPlayerUpdateError } = await updateHelper(
              table.players,
              {
                average: 0,
                games: 0,
                next_handicap: 0,
                updated_at: new Date().toISOString(),
              },
            )
              .eq('id', playerId)
              .eq('league_id', leagueId);
            if (emptyPlayerUpdateError)
              throw new Error(
                `Unable to clear player stats after score replacement: ${emptyPlayerUpdateError.message}`,
              );
            continue;
          }
          const { error: playerUpdateError } = await updateHelper(
            table.players,
            {
              average: Math.round(lastAverage),
              games: cumulativeGames,
              next_handicap: lastNextHandicap,
              updated_at: new Date().toISOString(),
            },
          )
            .eq('id', playerId)
            .eq('league_id', leagueId);
          if (playerUpdateError)
            throw new Error(
              `Unable to update player average: ${playerUpdateError.message}`,
            );
        }
      }
    } else if (affectedPlayerIds.length) {
      // A replaced player may have had only this match in their history.
      // Once its weekly score row is removed, clear the now-empty profile stats.
      const { error: emptyPlayersError } = await updateHelper(table.players, {
        average: 0,
        games: 0,
        next_handicap: 0,
        updated_at: new Date().toISOString(),
      })
        .in('id', affectedPlayerIds)
        .eq('league_id', leagueId);
      if (emptyPlayersError)
        throw new Error(
          `Unable to clear player stats after score replacement: ${emptyPlayersError.message}`,
        );
    }

    if (pointTotals) {
      if (
        !Number.isFinite(pointTotals.team1) ||
        !Number.isFinite(pointTotals.team2) ||
        pointTotals.team1 < 0 ||
        pointTotals.team2 < 0
      )
        throw new Error('Total points must be non-negative numbers.');
      const { data: existingTimetable, error: readPointsError } =
        await getHelper(table.timetable, 'recap_points')
          .eq('id', match.match_id)
          .eq('league_id', leagueId)
          .maybeSingle();
      if (readPointsError)
        throw new Error(
          `Scores saved, but existing point data could not be loaded: ${readPointsError.message}`,
        );
      const existingRecapPoints = ((existingTimetable as any)?.recap_points ??
        {}) as Record<string, any>;
      const { error: pointsError } = await updateHelper(table.timetable, {
        points_source: 'manual',
        recap_points: {
          ...existingRecapPoints,
          team1: Number(pointTotals.team1.toFixed(2)),
          team2: Number(pointTotals.team2.toFixed(2)),
        },
      })
        .eq('id', match.match_id)
        .eq('league_id', leagueId);
      if (pointsError)
        throw new Error(
          `Scores saved, but total points could not be updated: ${pointsError.message}`,
        );
    }

    if (scoreSaveOptions) {
      const { data: timetableRow, error: timetableReadError } = await getHelper(
        table.timetable,
        'recap_points',
      )
        .eq('id', match.match_id)
        .eq('league_id', leagueId)
        .maybeSingle();
      if (timetableReadError)
        throw new Error(
          `Scores saved, but draft state could not be loaded: ${timetableReadError.message}`,
        );

      const existingPoints = ((timetableRow as any)?.recap_points ??
        {}) as Record<string, any>;
      const savedSides = scoreSaveOptions.savedSidesAfter;
      const draftTeams: Record<string, any[]> = {};
      if (savedSides.length < 2) {
        (['team1', 'team2'] as const).forEach((side) => {
          if (savedSides.includes(side)) return;
          const pendingTeamId = String(match[side]?.id);
          draftTeams[side] = rows
            .filter((row) => String(row.team_id) === pendingTeamId)
            .sort((left, right) => left.order_index - right.order_index)
            .map((row) => ({
              player_id: row.player_id,
              hdc: Number(row.hdc) || 0,
              games: row.games,
              order_index: Number(row.order_index) || 0,
            }));
        });
      }
      const savedPoints = {
        ...(existingPoints._scoreState?.savedPoints ?? {}),
        ...Object.fromEntries(
          sidesToPersist.map((side) => [
            side,
            Number(scoreSaveOptions.savedPoints[side].toFixed(2)),
          ]),
        ),
      };
      const scoreState =
        savedSides.length === 2
          ? null
          : {
              savedSides,
              draftTeams,
              savedPoints,
              savedPlayerPoints: {
                ...(existingPoints._scoreState?.savedPlayerPoints ?? {}),
                ...Object.fromEntries(
                  sidesToPersist.map((side) => [
                    side,
                    scoreSaveOptions.savedPlayerPoints[side],
                  ]),
                ),
              },
            };
      const nextPoints = { ...existingPoints };
      if (scoreState) nextPoints._scoreState = scoreState;
      else delete nextPoints._scoreState;
      if (!scoreState) nextPoints._savedPoints = savedPoints;

      const { error: scoreStateError } = await updateHelper(table.timetable, {
        recap_points: nextPoints,
      })
        .eq('id', match.match_id)
        .eq('league_id', leagueId);
      if (scoreStateError)
        throw new Error(
          `Scores saved, but draft status could not be updated: ${scoreStateError.message}`,
        );
    } else {
      const { data: timetableRow, error: timetableReadError } = await getHelper(
        table.timetable,
        'recap_points',
      )
        .eq('id', match.match_id)
        .eq('league_id', leagueId)
        .maybeSingle();
      if (timetableReadError)
        throw new Error(
          `Scores saved, but draft status could not be loaded: ${timetableReadError.message}`,
        );
      const existingPoints = ((timetableRow as any)?.recap_points ??
        {}) as Record<string, any>;
      if (existingPoints._scoreState) {
        const nextPoints = { ...existingPoints };
        delete nextPoints._scoreState;
        const { error: clearDraftError } = await updateHelper(table.timetable, {
          recap_points: nextPoints,
        })
          .eq('id', match.match_id)
          .eq('league_id', leagueId);
        if (clearDraftError)
          throw new Error(
            `Scores saved, but previous draft status could not be cleared: ${clearDraftError.message}`,
          );
      }
    }

    await reloadMatchData(weekNumber, blockId);
    if (showSuccessToast) toast.success('Match scores saved.');
    return true;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to save match scores.';
    toast.error(message, errorToastStyle);
    return false;
  } finally {
    setIsLoading(false);
  }
};

/* Creates a new team within a league. */
export const addTeam = async (
  name: string,
  leagueId: string | number,
): Promise<LeagueTeam | null> => {
  try {
    const trimmedName = name.trim().toLocaleUpperCase();

    if (!trimmedName) {
      toast.error('Please enter a team name.', errorToastStyle);
      return null;
    }
    if (normalizeName(trimmedName) === 'blind') {
      toast.error(
        'Blind is reserved for automatic scheduling.',
        errorToastStyle,
      );
      return null;
    }

    const leagueRules = await getLeagueRegistrationRules(leagueId);

    const { data: existingTeams, error: teamsError } = await supabase
      .from(table.teams)
      .select('name, archived_at')
      .eq('league_id', leagueId);

    if (teamsError) {
      toast.error(
        'Unable to check existing team names: ' + teamsError.message,
        errorToastStyle,
      );
      return null;
    }

    if (
      (existingTeams ?? []).some(
        (team) => normalizeName(team.name ?? '') === normalizeName(trimmedName),
      )
    ) {
      toast.error(
        'A team with this name already exists in the league.',
        errorToastStyle,
      );
      return null;
    }

    const maxTeams = Number(leagueRules?.number_of_teams);
    const activeTeamCount = (existingTeams ?? []).filter(
      (team) => !team.archived_at && normalizeName(team.name ?? '') !== 'blind',
    ).length;
    if (
      Number.isSafeInteger(maxTeams) &&
      maxTeams > 0 &&
      activeTeamCount >= maxTeams
    ) {
      toast.error(
        `This league allows up to ${maxTeams} registered teams.`,
        errorToastStyle,
      );
      return null;
    }

    const createdAt = new Date().toISOString();

    const { data, error } = await insertHelper(table.teams, {
      name: trimmedName,
      league_id: leagueId,
      created_at: createdAt,
    })
      .select('id, name, league_id, notes, created_at, updated_at')
      .single();

    if (error) {
      toast.error('Error creating team: ' + error.message, errorToastStyle);
      return null;
    }

    const createdTeam = data as unknown as LeagueTeam;
    await recordTeamActivity(leagueId, createdTeam.id, 'team.created', {
      team_name: createdTeam.name,
    });
    return createdTeam;
  } catch (err) {
    catchError('Error creating team: ', err);
    return null;
  }
};

/* Creates multiple teams within a league. */
export const addTeams = async (
  names: string[],
  leagueId: string | number,
): Promise<LeagueTeam[]> => {
  try {
    const uniqueNames = new Map<string, string>();

    for (const rawName of names) {
      const name = rawName.trim().toLocaleUpperCase();
      if (!name) continue;

      const key = normalizeName(name);
      if (!uniqueNames.has(key)) uniqueNames.set(key, name);
    }

    if (uniqueNames.size === 0) {
      toast.error('Enter at least one team name.', errorToastStyle);
      return [];
    }
    if (uniqueNames.has('blind')) {
      toast.error(
        'Blind is reserved for automatic scheduling. Remove it from the team list.',
        errorToastStyle,
      );
      return [];
    }

    const leagueRules = await getLeagueRegistrationRules(leagueId);

    const { data: existingTeams, error: teamsError } = await supabase
      .from(table.teams)
      .select('name, archived_at')
      .eq('league_id', leagueId);

    if (teamsError) {
      toast.error(
        'Unable to check existing team names: ' + teamsError.message,
        errorToastStyle,
      );
      return [];
    }

    const existingNames = new Set(
      (existingTeams ?? []).map((team) => normalizeName(team.name ?? '')),
    );

    const namesToInsert = Array.from(uniqueNames.entries())
      .filter(([key]) => !existingNames.has(key))
      .map(([, name]) => name);

    const maxTeams = Number(leagueRules?.number_of_teams);
    const activeTeamCount = (existingTeams ?? []).filter(
      (team) => !team.archived_at && normalizeName(team.name ?? '') !== 'blind',
    ).length;
    if (
      Number.isSafeInteger(maxTeams) &&
      maxTeams > 0 &&
      activeTeamCount + namesToInsert.length > maxTeams
    ) {
      const remaining = Math.max(0, maxTeams - activeTeamCount);
      toast.error(
        `Only ${remaining} registered team slot(s) remain.`,
        errorToastStyle,
      );
      return [];
    }

    if (namesToInsert.length === 0) {
      toast.error(
        'All entered team names already exist in this league.',
        errorToastStyle,
      );
      return [];
    }

    const createdAt = new Date().toISOString();

    const teams = namesToInsert.map((name) => ({
      name,
      league_id: leagueId,
      created_at: createdAt,
    }));

    const { data, error } = await insertHelper(table.teams, teams).select(
      'id, name, league_id, notes, created_at, updated_at',
    );

    if (error) {
      toast.error('Error creating teams: ' + error.message, errorToastStyle);
      return [];
    }

    const createdTeams = (data ?? []) as unknown as LeagueTeam[];
    await Promise.all(
      createdTeams.map((team) =>
        recordTeamActivity(leagueId, team.id, 'team.created', {
          team_name: team.name,
        }),
      ),
    );
    return createdTeams;
  } catch (err) {
    catchError('Error creating teams: ', err);
    return [];
  }
};

/** Returns the reserved Blind team for an odd roster, creating/reactivating it when needed. */
export const ensureBlindTeamForLeague = async (
  leagueId: string | number,
): Promise<LeagueTeam | null> => {
  const { data: rawTeams, error } = await supabase
    .from(table.teams)
    .select('id, name, league_id, notes, created_at, updated_at, archived_at')
    .eq('league_id', leagueId);
  if (error)
    throw new Error(`Unable to prepare the Blind team: ${error.message}`);

  const teams = (rawTeams ?? []) as unknown as Array<
    LeagueTeam & { archived_at?: string | null }
  >;
  const registeredCount = teams.filter(
    (team) =>
      team.name.trim().toLocaleLowerCase() !== 'blind' && !team.archived_at,
  ).length;
  if (registeredCount % 2 === 0) return null;

  const existingBlind = teams.find(
    (team) => team.name.trim().toLocaleLowerCase() === 'blind',
  );
  if (existingBlind && !existingBlind.archived_at) return existingBlind;

  if (existingBlind) {
    const { data, error: restoreError } = await supabase
      .from(table.teams)
      .update({ archived_at: null, updated_at: new Date().toISOString() })
      .eq('id', existingBlind.id)
      .eq('league_id', leagueId)
      .select('id, name, league_id, notes, created_at, updated_at')
      .single();
    if (restoreError)
      throw new Error(
        `Unable to restore the Blind team: ${restoreError.message}`,
      );
    return data as unknown as LeagueTeam;
  }

  const { data, error: insertError } = await insertHelper(table.teams, {
    name: 'Blind',
    league_id: leagueId,
    created_at: new Date().toISOString(),
  })
    .select('id, name, league_id, notes, created_at, updated_at')
    .single();
  if (insertError)
    throw new Error(`Unable to create the Blind team: ${insertError.message}`);
  return data as unknown as LeagueTeam;
};

/* Adds a match to the league timetable for a specific week, block, and lane. */
export const addMatchToSchedule = async (
  leagueId: string | number,
  blockId: string | number,
  weekNumber: number,
  team1Id: string | number,
  team2Id: string | number,
  lane: string | number,
  scheduledDate: string,
  scheduleType: 'regular' | 'pre_bowl' | 'post_bowl',
): Promise<boolean | null> => {
  try {
    if (!Number.isSafeInteger(weekNumber) || weekNumber < 1) {
      throw new Error('Week number must be a positive whole number.');
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
      Number.isNaN(Date.parse(`${scheduledDate}T00:00:00Z`))
    ) {
      throw new Error('Choose a valid session date.');
    }
    const { data: leagueData, error: leagueError } = await supabase
      .from(table.leagues)
      .select(
        'number_of_weeks, number_of_teams, number_of_blocks, starting_lane, total_lanes, setup_config',
      )
      .eq('id', leagueId)
      .maybeSingle();
    if (leagueError || !leagueData) {
      throw new Error(leagueError?.message ?? 'League setup was not found.');
    }

    const league = leagueData as unknown as {
      number_of_weeks: number | null;
      number_of_teams: number | null;
      number_of_blocks: number | null;
      starting_lane: number | null;
      total_lanes: number | null;
      setup_config: Record<string, unknown> | null;
    };
    const setupConfig = league.setup_config ?? {};
    const configuredWeeks = Number(
      setupConfig.schedule_weeks ?? league.number_of_weeks,
    );
    const blockCount = Math.max(1, Number(league.number_of_blocks) || 1);
    const plannedTeams = Number(league.number_of_teams) || 0;
    const weekLimit =
      Number.isSafeInteger(configuredWeeks) && configuredWeeks > 0
        ? Math.ceil(configuredWeeks / blockCount)
        : Math.max(0, plannedTeams + (plannedTeams % 2) - 1);
    if (weekLimit > 0 && weekNumber > weekLimit) {
      throw new Error(
        `Week must be between 1 and ${weekLimit} for this block.`,
      );
    }
    if (scheduleType === 'pre_bowl' && setupConfig.allow_pre_bowl !== true) {
      throw new Error('Pre-bowling is disabled in League Setup.');
    }
    if (scheduleType === 'post_bowl' && setupConfig.allow_post_bowl !== true) {
      throw new Error('Post-bowling is disabled in League Setup.');
    }
    if (
      scheduleType === 'post_bowl' &&
      setupConfig.block_post_bowl_final === true &&
      weekLimit > 0 &&
      weekNumber === weekLimit
    ) {
      throw new Error(
        'Post-bowling is blocked in the final week by League Setup.',
      );
    }

    const block = await getHelper(table.blocks, 'id')
      .eq('id', blockId)
      .eq('league_id', leagueId)
      .maybeSingle();
    if (block.error || !block.data) {
      throw new Error(
        block.error?.message ?? 'The selected block is not in this league.',
      );
    }

    const [
      { data: selectedTeams, error: teamsError },
      { data: sameWeekMatches, error: matchesError },
    ] = await Promise.all([
      getHelper(table.teams, 'id, name')
        .in('id', [team1Id, team2Id])
        .eq('league_id', leagueId)
        .is('archived_at', null),
      getHelper(table.timetable, 'id, team1_id, team2_id, lane')
        .eq('league_id', leagueId)
        .eq('block_id', blockId)
        .eq('week_number', weekNumber),
    ]);
    if (teamsError || (selectedTeams?.length ?? 0) !== 2) {
      throw new Error(
        teamsError?.message ??
          'Both selected teams must be active teams in this league.',
      );
    }
    if (matchesError)
      throw new Error(`Unable to check this week: ${matchesError.message}`);

    const startLane = Number(league.starting_lane);
    const lastLane = Number(league.total_lanes);
    const validLanes =
      Number.isInteger(startLane) &&
      Number.isInteger(lastLane) &&
      lastLane >= startLane
        ? Array.from(
            { length: Math.floor((lastLane - startLane + 1) / 2) },
            (_, index) =>
              `${startLane + index * 2}-${startLane + index * 2 + 1}`,
          )
        : [];
    if (validLanes.length && !validLanes.includes(String(lane))) {
      throw new Error('Choose a lane pair included in this league’s setup.');
    }

    const existing = (sameWeekMatches ?? []) as unknown as Array<{
      team1_id: string | number;
      team2_id: string | number;
      lane: string;
    }>;
    const chosenTeams = new Set([String(team1Id), String(team2Id)]);
    if (
      existing.some(
        (match) =>
          chosenTeams.has(String(match.team1_id)) ||
          chosenTeams.has(String(match.team2_id)),
      )
    ) {
      throw new Error(
        'A selected team already has a match in this block and week.',
      );
    }
    if (existing.some((match) => String(match.lane) === String(lane))) {
      throw new Error(
        'This lane pair is already assigned in this block and week.',
      );
    }

    const { error } = await insertHelper(table.timetable, {
      league_id: leagueId,
      block_id: blockId,
      week_number: weekNumber,
      team1_id: team1Id,
      team2_id: team2Id,
      lane: lane,
      scheduled_date: scheduledDate,
      schedule_type: scheduleType,
    });

    if (error) {
      toast.error('Error scheduling match: ' + error.message, errorToastStyle);
      return false;
    }

    return true;
  } catch (err) {
    catchError('Error scheduling match: ', err);
    return null;
  }
};

/** Atomically imports a complete lane assignment into one block and week. */
export const addImportedScheduleMatches = async (
  leagueId: string | number,
  blockId: string | number,
  weekNumber: number,
  scheduledDate: string,
  scheduleType: 'regular' | 'pre_bowl' | 'post_bowl',
  matches: LaneAssignmentMatch[],
): Promise<boolean> => {
  try {
    if (!Number.isSafeInteger(weekNumber) || weekNumber < 1)
      throw new Error('Week number must be a positive whole number.');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) ||
      Number.isNaN(Date.parse(`${scheduledDate}T00:00:00Z`))
    )
      throw new Error('Choose a valid session date.');
    if (!matches.length)
      throw new Error('The PDF contains no matches to import.');

    const { data: leagueData, error: leagueError } = await supabase
      .from(table.leagues)
      .select(
        'number_of_weeks, number_of_teams, number_of_blocks, starting_lane, total_lanes, setup_config',
      )
      .eq('id', leagueId)
      .maybeSingle();
    if (leagueError || !leagueData)
      throw new Error(leagueError?.message ?? 'League setup was not found.');
    const league = leagueData as unknown as {
      number_of_weeks: number | null;
      number_of_teams: number | null;
      number_of_blocks: number | null;
      starting_lane: number | null;
      total_lanes: number | null;
      setup_config: Record<string, unknown> | null;
    };
    const setupConfig = league.setup_config ?? {};
    const configuredWeeks = Number(
      setupConfig.schedule_weeks ?? league.number_of_weeks,
    );
    const blockCount = Math.max(1, Number(league.number_of_blocks) || 1);
    const plannedTeams = Number(league.number_of_teams) || 0;
    const weekLimit =
      Number.isSafeInteger(configuredWeeks) && configuredWeeks > 0
        ? Math.ceil(configuredWeeks / blockCount)
        : Math.max(0, plannedTeams + (plannedTeams % 2) - 1);
    if (weekLimit > 0 && weekNumber > weekLimit)
      throw new Error(
        `Week must be between 1 and ${weekLimit} for this block.`,
      );
    if (scheduleType === 'pre_bowl' && setupConfig.allow_pre_bowl !== true)
      throw new Error('Pre-bowling is disabled in League Setup.');
    if (scheduleType === 'post_bowl' && setupConfig.allow_post_bowl !== true)
      throw new Error('Post-bowling is disabled in League Setup.');
    if (
      scheduleType === 'post_bowl' &&
      setupConfig.block_post_bowl_final === true &&
      weekLimit > 0 &&
      weekNumber === weekLimit
    )
      throw new Error(
        'Post-bowling is blocked in the final week by League Setup.',
      );

    const { data: block, error: blockError } = await getHelper(
      table.blocks,
      'id',
    )
      .eq('id', blockId)
      .eq('league_id', leagueId)
      .maybeSingle();
    if (blockError || !block)
      throw new Error(
        blockError?.message ?? 'The selected block is not in this league.',
      );

    const allTeamIds = matches.flatMap((match) => [
      match.team1Id,
      match.team2Id,
    ]);
    const normalizedTeamIds = allTeamIds.map(String);
    if (normalizedTeamIds.some((id) => !id))
      throw new Error('Choose a league team for every lane in the PDF.');
    if (new Set(normalizedTeamIds).size !== normalizedTeamIds.length)
      throw new Error(
        'Each team may appear only once in this week’s lane assignment.',
      );
    if (
      new Set(matches.map((match) => String(match.lane))).size !==
      matches.length
    )
      throw new Error('The PDF contains a duplicate lane pair.');
    if (
      matches.some((match) => String(match.team1Id) === String(match.team2Id))
    )
      throw new Error('A team cannot play against itself.');

    const startingLane = Number(league.starting_lane);
    const lastLane = Number(league.total_lanes);
    const validLanes =
      Number.isInteger(startingLane) &&
      Number.isInteger(lastLane) &&
      lastLane >= startingLane
        ? Array.from(
            { length: Math.floor((lastLane - startingLane + 1) / 2) },
            (_, index) =>
              `${startingLane + index * 2}-${startingLane + index * 2 + 1}`,
          )
        : [];
    if (
      validLanes.length &&
      matches.some((match) => !validLanes.includes(String(match.lane)))
    )
      throw new Error(
        'The PDF includes a lane pair outside this league’s setup.',
      );

    const [
      { data: leagueTeams, error: teamError },
      { data: existingMatches, error: matchesError },
    ] = await Promise.all([
      getHelper(table.teams, 'id')
        .in('id', allTeamIds)
        .eq('league_id', leagueId)
        .is('archived_at', null),
      getHelper(table.timetable, 'team1_id, team2_id, lane')
        .eq('league_id', leagueId)
        .eq('block_id', blockId)
        .eq('week_number', weekNumber),
    ]);
    if (
      teamError ||
      (leagueTeams?.length ?? 0) !== new Set(normalizedTeamIds).size
    )
      throw new Error(
        teamError?.message ??
          'One or more mapped teams are not active in this league.',
      );
    if (matchesError)
      throw new Error(
        `Unable to check existing matches: ${matchesError.message}`,
      );
    const plannedTeamSet = new Set(normalizedTeamIds);
    const plannedLaneSet = new Set(matches.map((match) => String(match.lane)));
    const conflicts = (existingMatches ?? []) as unknown as Array<{
      team1_id: string | number;
      team2_id: string | number;
      lane: string;
    }>;
    const usedTeam = conflicts.find(
      (match) =>
        plannedTeamSet.has(String(match.team1_id)) ||
        plannedTeamSet.has(String(match.team2_id)),
    );
    if (usedTeam)
      throw new Error(
        'One or more imported teams already have a match in this block and week.',
      );
    if (conflicts.some((match) => plannedLaneSet.has(String(match.lane))))
      throw new Error(
        'One or more imported lane pairs are already used in this block and week.',
      );

    const rows = matches.map((match) => ({
      league_id: leagueId,
      block_id: blockId,
      week_number: weekNumber,
      team1_id: match.team1Id,
      team2_id: match.team2Id,
      lane: match.lane,
      scheduled_date: scheduledDate,
      schedule_type: scheduleType,
    }));
    const { error: insertError } = await insertHelper(table.timetable, rows);
    if (insertError)
      throw new Error(`Unable to import timetable: ${insertError.message}`);
    return true;
  } catch (error) {
    catchError('Unable to import lane assignment: ', error);
    return false;
  }
};
