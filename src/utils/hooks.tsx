import {
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { FormEvent } from 'react';
import {
  AnalyticsScoreType,
  ArchivedPlayer,
  ArchivedTeam,
  BlockSetupDialogFormValues,
  PendingPlayerAction,
  ParsedRecap,
  LeagueStatistics,
  PlayerRow,
  TeamActivity,
} from './type';
import {
  checkIfLeagueHasBlocks,
  getLeaguesByUser,
  getTeamsWithMembersByLeague,
  loginUser,
} from './api/get';
import { Context } from './provider';
import {
  AnalyticsData,
  DashboardData,
  HandicapChangeHistory,
  HandicapSetting,
  Lane,
  League,
  LeagueBlock,
  LeagueMember,
  LeagueTeam,
  LeagueTeamWithMembers,
  MatchData,
  MatchesByBlock,
  User,
} from './interfaces';
import { TEAM_PAGE_SIZE } from './constants/teams';
import { initialLeagueSetupValues } from './constants/league';
import {
  SCORES_INITIAL_ACTIVE_PLAYERS,
  SCORES_INITIAL_BLOCK_NUMBER,
  SCORES_INITIAL_BLOCKS,
  SCORES_INITIAL_LOADING,
  SCORES_INITIAL_LOAD_ERROR,
  SCORES_INITIAL_PLAYER_DIALOG_OPEN,
  SCORES_INITIAL_PLAYER_TEAM_ID,
  SCORES_INITIAL_PLAYER_NAME,
  SCORES_INITIAL_PLAYER_TYPE,
  SCORES_INITIAL_PLAYER_GENDER,
  SCORES_INITIAL_PLAYER_CREATING,
  SCORES_INITIAL_HANDICAP_SETTINGS,
  SCORES_INITIAL_MATCHES,
  SCORES_INITIAL_PLAYER_DROPDOWNS,
  SCORES_INITIAL_PLAYER_SCORES,
  SCORES_INITIAL_SAVED_MATCHES,
  SCORES_INITIAL_WEEK,
  SCORES_INITIAL_WEEKS,
} from './constants/scores';
import {
  PLAYER_DEFAULT_FILTERS,
  PLAYER_DEFAULT_STATUS,
  PLAYER_SETUP_RULE_KEYS,
} from './constants/players';
import type { PlayerRosterType } from './constants/players';
import {
  addPlayerRecordsInBulk,
  filterPlayerRows,
  openAddPlayerForm,
  openBulkAddPlayerForm,
  openEditPlayerForm,
  nonNegativeSetupNumber,
  positiveSetupNumber,
  resetPlayerForm,
  runPlayerActions,
  savePlayerRecord,
  toActivePlayerRows,
  getBowlerCategory,
} from '../functions/players';
import {
  emptyRanges,
  RangeFilters,
  SortDirection,
  SortField,
} from './constants/handicap';
import { ANALYTICS_CHANGE_ALERT_PINS } from './constants/analytics';
import {
  TIMETABLE_EMPTY_BLOCKS,
  TIMETABLE_EMPTY_LANES,
  TIMETABLE_EMPTY_MATCHES,
  TIMETABLE_EMPTY_TEAMS,
  TIMETABLE_EMPTY_USED_RESOURCES,
  TIMETABLE_INITIAL_BLOCK_NUMBER,
  TIMETABLE_INITIAL_CREATING_MATCH,
  TIMETABLE_INITIAL_DELETING_MATCH,
  TIMETABLE_INITIAL_DELETE_DIALOG_MATCH_ID,
  TIMETABLE_INITIAL_EDITING_MATCH_ID,
  TIMETABLE_INITIAL_FILTERS,
  TIMETABLE_INITIAL_LOAD_ERROR,
  TIMETABLE_INITIAL_MATCH_FORM,
  TIMETABLE_INITIAL_IMPORT_STATE,
  TIMETABLE_INITIAL_SAVING_SESSION_DATE,
  TIMETABLE_INITIAL_SESSION_DATE,
  TIMETABLE_INITIAL_SELECTED_IDS,
} from './constants/timetable';

const BOWLING_SESSION_STORAGE_KEYS = [
  'bowling-auth',
  'bowling-user-data',
  'bowling-auth-expires-at',
  'bowling-previously-selected-league',
] as const;

const clearBowlingSessionStorage = () => {
  BOWLING_SESSION_STORAGE_KEYS.forEach((key) => sessionStorage.removeItem(key));
};

/* Returns the current context value and throws an error if used outside the Provider. */
export const UseHook = () => {
  const context = useContext(Context);
  if (!context) {
    throw new Error('Hook must be used within Provider');
  }
  return context;
};

/** Analytics page state and active league context. */
export const useAnalyticsSection = () => {
  const { selectedLeague, selectedLeagueName, listOfLeaguesByUser } = UseHook();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [blockFilter, setBlockFilter] = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [playerFilter, setPlayerFilter] = useState('all');
  const [fromSession, setFromSession] = useState('all');
  const [toSession, setToSession] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [scoreType, setScoreType] = useState<AnalyticsScoreType>('scratch');
  const [trendTeamFilter, setTrendTeamFilter] = useState('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareSearch, setCompareSearch] = useState('');
  const [trendView, setTrendView] = useState<'average' | 'handicap' | 'score'>(
    'average',
  );
  const [periodAFrom, setPeriodAFrom] = useState('auto');
  const [periodATo, setPeriodATo] = useState('auto');
  const [periodBFrom, setPeriodBFrom] = useState('auto');
  const [periodBTo, setPeriodBTo] = useState('auto');
  const [alertThreshold, setAlertThreshold] = useState(
    ANALYTICS_CHANGE_ALERT_PINS,
  );
  const [detailId, setDetailId] = useState('');
  const [historySort, setHistorySort] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  }>({ key: 'playerName', direction: 'asc' });

  return {
    selectedLeague,
    selectedLeagueName,
    listOfLeaguesByUser,
    data,
    setData,
    loading,
    setLoading,
    error,
    setError,
    reload,
    setReload,
    blockFilter,
    setBlockFilter,
    teamFilter,
    setTeamFilter,
    playerFilter,
    setPlayerFilter,
    fromSession,
    setFromSession,
    toSession,
    setToSession,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    scoreType,
    setScoreType,
    trendTeamFilter,
    setTrendTeamFilter,
    compareIds,
    setCompareIds,
    compareOpen,
    setCompareOpen,
    compareSearch,
    setCompareSearch,
    trendView,
    setTrendView,
    periodAFrom,
    setPeriodAFrom,
    periodATo,
    setPeriodATo,
    periodBFrom,
    setPeriodBFrom,
    periodBTo,
    setPeriodBTo,
    alertThreshold,
    setAlertThreshold,
    detailId,
    setDetailId,
    historySort,
    setHistorySort,
  };
};

/** Statistics page state scoped to the active page instance. */
export const useStatisticsSection = () => {
  const { selectedLeague, selectedLeagueName, listOfLeaguesByUser } = UseHook();
  const [statistics, setStatistics] = useState<LeagueStatistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [blockFilter, setBlockFilter] = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');
  const [awardWeekFilter, setAwardWeekFilter] = useState('all');

  return {
    selectedLeague,
    selectedLeagueName,
    listOfLeaguesByUser,
    statistics,
    setStatistics,
    loading,
    setLoading,
    error,
    setError,
    reloadKey,
    setReloadKey,
    blockFilter,
    setBlockFilter,
    teamFilter,
    setTeamFilter,
    awardWeekFilter,
    setAwardWeekFilter,
  };
};

/** Local form state for adding players to a team. */
export const useAddPlayerFormState = () => {
  const [average, setAverage] = useState('');
  const [gender, setGender] = useState('');
  const [bowlerCategory, setBowlerCategory] = useState<'graded' | 'open'>(
    'graded',
  );
  return {
    average,
    setAverage,
    gender,
    setGender,
    bowlerCategory,
    setBowlerCategory,
  };
};

/** Independent state for the archived players panel. */
export const useArchivedPlayersPanelState = () => {
  const [players, setPlayers] = useState<ArchivedPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  return {
    players,
    setPlayers,
    loading,
    setLoading,
    restoringId,
    setRestoringId,
    error,
    setError,
    expanded,
    setExpanded,
  };
};

/** Independent state for the archived teams panel. */
export const useArchivedTeamsPanelState = () => {
  const [teams, setTeams] = useState<ArchivedTeam[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  return {
    teams,
    setTeams,
    loading,
    setLoading,
    restoringId,
    setRestoringId,
    error,
    setError,
    message,
    setMessage,
    expanded,
    setExpanded,
  };
};

/** Reusable isolated pagination state for a list component. */
export const usePaginationState = () => {
  const [currentPage, setCurrentPage] = useState(1);
  return { currentPage, setCurrentPage };
};

/** Local state for the recap import dialog, kept in the shared hooks module. */
export const useScoreRecapImportState = () => {
  const [parsed, setParsed] = useState<ParsedRecap | null>(null);
  const [fileName, setFileName] = useState('');
  const [playerMap, setPlayerMap] = useState<Record<string, string>>({});
  const [overwriteExisting, setOverwriteExisting] = useState(false);
  const [pointsSource, setPointsSource] = useState<'system' | 'recap'>(
    'system',
  );
  const [isReading, setIsReading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  return {
    parsed,
    setParsed,
    fileName,
    setFileName,
    playerMap,
    setPlayerMap,
    overwriteExisting,
    setOverwriteExisting,
    pointsSource,
    setPointsSource,
    isReading,
    setIsReading,
    isSaving,
    setIsSaving,
    progress,
    setProgress,
    error,
    setError,
  };
};

/** Isolated edit state for each score match card. */
export const useScoreMatchEditState = () => {
  const [editingSaved, setEditingSaved] = useState(false);
  const [pointDraft, setPointDraft] = useState<{
    team1: string;
    team2: string;
  } | null>(null);
  const [pointsChanged, setPointsChanged] = useState(false);
  const [editSnapshot, setEditSnapshot] = useState<{
    activePlayers: any;
    playerScores: any;
    team1Points: string;
    team2Points: string;
  } | null>(null);
  return {
    editingSaved,
    setEditingSaved,
    pointDraft,
    setPointDraft,
    pointsChanged,
    setPointsChanged,
    editSnapshot,
    setEditSnapshot,
  };
};

/** Isolated drag state for each score table. */
export const useScoreTableDragState = () => {
  const [draggedPlayerId, setDraggedPlayerId] = useState<string | null>(null);
  return { draggedPlayerId, setDraggedPlayerId };
};

/** Page-local Teams state and league-scoped team loading/filtering. */
export const useTeamsSection = () => {
  const state = UseHook();
  const {
    selectedLeague,
    searchQuery,
    setSearchQuery,
    teams,
    setTeams,
    teamsReloadKey,
    setIsLoadingTeams,
    setTeamsLoadError,
    selectedTeams,
    setSelectedTeams,
    setSelectedTeam,
    setSelectedPlayers,
    setBulkDeleteMode,
    setBulkTeamDeleteMode,
    setBulkPlayerTypeValue,
    setBulkTransferTeamId,
    setOpenTeamMenu,
    setPendingDeleteType,
    setDialogOpen,
    setBulkTeamDialogOpen,
    setEditingTeamId,
    setEditingPlayerId,
    setNewPlayerName,
    setMultiplePlayerNames,
    setMultipleTeamNames,
    setNewTeamName,
    setConfirmOpen,
  } = state;
  const [currentPage, setCurrentPage] = useState(1);
  const [bulkArchiveConfirmOpen, setBulkArchiveConfirmOpen] = useState(false);
  const [bulkArchivingTeams, setBulkArchivingTeams] = useState(false);
  const query = searchQuery.trim().toLocaleLowerCase();
  const filteredTeams = useMemo(
    () =>
      [...teams]
        .sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
        )
        .map((team) => ({
          ...team,
          members: team.members.filter(
            (player) =>
              !player.archived_at &&
              (!query ||
                team.name.toLocaleLowerCase().includes(query) ||
                player.name.toLocaleLowerCase().includes(query)),
          ),
          shouldShow:
            !query ||
            team.name.toLocaleLowerCase().includes(query) ||
            team.members.some(
              (player) =>
                !player.archived_at &&
                player.name.toLocaleLowerCase().includes(query),
            ),
        }))
        .filter((team) => team.shouldShow)
        .map(({ shouldShow: _shouldShow, ...team }) => team),
    [teams, query],
  );
  const pageSize = TEAM_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredTeams.length / pageSize));
  const paginatedTeams = filteredTeams.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const selectedTeamRecords = teams.filter((team) =>
    selectedTeams.some((id) => String(id) === String(team.id)),
  );
  const allVisibleTeamsSelected =
    filteredTeams.length > 0 &&
    filteredTeams.every((team) =>
      selectedTeams.some((id) => String(id) === String(team.id)),
    );

  useEffect(() => setCurrentPage(1), [searchQuery, selectedLeague]);
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);
  useEffect(() => {
    setTeams([]);
    setSearchQuery('');
    setSelectedTeam(null);
    setSelectedTeams([]);
    setSelectedPlayers({});
    setBulkDeleteMode({});
    setBulkTeamDeleteMode(false);
    setBulkPlayerTypeValue({});
    setBulkTransferTeamId({});
    setOpenTeamMenu(null);
    setPendingDeleteType(null);
    setDialogOpen(false);
    setBulkTeamDialogOpen(false);
    setEditingTeamId(null);
    setEditingPlayerId(null);
    setNewPlayerName('');
    setMultiplePlayerNames('');
    setMultipleTeamNames('');
    setNewTeamName('');
    setConfirmOpen(false);
  }, [
    selectedLeague,
    setTeams,
    setSearchQuery,
    setSelectedTeam,
    setSelectedTeams,
    setSelectedPlayers,
    setBulkDeleteMode,
    setBulkTeamDeleteMode,
    setBulkPlayerTypeValue,
    setBulkTransferTeamId,
    setOpenTeamMenu,
    setPendingDeleteType,
    setDialogOpen,
    setBulkTeamDialogOpen,
    setEditingTeamId,
    setEditingPlayerId,
    setNewPlayerName,
    setMultiplePlayerNames,
    setMultipleTeamNames,
    setNewTeamName,
    setConfirmOpen,
  ]);
  useEffect(() => {
    let current = true;
    const load = async () => {
      setIsLoadingTeams(true);
      setTeamsLoadError(null);
      try {
        const rows = await getTeamsWithMembersByLeague(selectedLeague);
        if (current) setTeams(rows);
      } catch (error) {
        if (current) {
          setTeams([]);
          setTeamsLoadError(
            error instanceof Error ? error.message : 'Unable to load teams.',
          );
        }
      } finally {
        if (current) setIsLoadingTeams(false);
      }
    };
    void load();
    return () => {
      current = false;
    };
  }, [
    selectedLeague,
    teamsReloadKey,
    setTeams,
    setIsLoadingTeams,
    setTeamsLoadError,
  ]);

  return {
    currentPage,
    setCurrentPage,
    bulkArchiveConfirmOpen,
    setBulkArchiveConfirmOpen,
    bulkArchivingTeams,
    setBulkArchivingTeams,
    filteredTeams,
    totalPages,
    paginatedTeams,
    selectedTeamRecords,
    allVisibleTeamsSelected,
  };
};

/** Player page state, league-scoped data loading, and derived roster values. */
export const usePlayersSection = () => {
  const { selectedLeague, listOfLeaguesByUser, teams, setTeams } = UseHook();
  const league = listOfLeaguesByUser.find(
    (item) => String(item.id) === String(selectedLeague),
  );
  const config = (league?.setup_config ?? {}) as Record<string, unknown>;
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>(
    PLAYER_DEFAULT_FILTERS.team,
  );
  const [typeFilter, setTypeFilter] = useState<string>(
    PLAYER_DEFAULT_FILTERS.rosterType,
  );
  const [statusFilter, setStatusFilter] = useState<string>(
    PLAYER_DEFAULT_FILTERS.status,
  );
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PlayerRow | null>(null);
  const [name, setName] = useState('');
  const [teamId, setTeamId] = useState('');
  const [rosterType, setRosterType] = useState<PlayerRosterType>('regular');
  const [status, setStatus] = useState<string>(PLAYER_DEFAULT_STATUS);
  const [notes, setNotes] = useState('');
  const [average, setAverage] = useState('');
  const [gender, setGender] = useState('');
  const [bowlerCategory, setBowlerCategory] = useState<'graded' | 'open'>(
    'graded',
  );
  const [bulkNames, setBulkNames] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingPlayerAction>(null);
  const [archivedRefreshKey, setArchivedRefreshKey] = useState(0);
  const players = useMemo(() => toActivePlayerRows(teams), [teams]);
  const filteredPlayers = useMemo(
    () =>
      filterPlayerRows(players, query, teamFilter, typeFilter, statusFilter),
    [players, query, teamFilter, typeFilter, statusFilter],
  );
  const activeCount = players.filter(
    (player) => (player.status ?? 'active') === 'active',
  ).length;
  const gradedCount = players.filter(
    (player) =>
      getBowlerCategory(
        player.average,
        config,
        player.games,
        player.bowler_category,
      ) === 'graded',
  ).length;
  const openCount = players.filter(
    (player) =>
      getBowlerCategory(
        player.average,
        config,
        player.games,
        player.bowler_category,
      ) === 'open',
  ).length;
  const rosterMax = positiveSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.maxRosterSize,
  );
  const gradedMin = positiveSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.gradedBowlersMin,
  );
  const openMax = nonNegativeSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.openBowlersMax,
  );
  const openPerWeek = nonNegativeSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.openBowlersPerWeek,
  );
  const threshold = positiveSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.openAverageThreshold,
  );
  const minimumPlayers = positiveSetupNumber(
    config,
    PLAYER_SETUP_RULE_KEYS.minimumPlayersStart,
  );
  const playerFormSetters = {
    setName,
    setTeamId,
    setRosterType,
    setStatus,
    setNotes,
    setAverage,
    setGender,
    setBowlerCategory,
    setBulkNames,
    setBulkMode,
    setEditing,
  };
  const resetForm = () => resetPlayerForm(playerFormSetters);
  const openAdd = () =>
    openAddPlayerForm(teams, { ...playerFormSetters, setDialogOpen });
  const openBulkAdd = () =>
    openBulkAddPlayerForm(teams, { ...playerFormSetters, setDialogOpen });
  const openEdit = (player: PlayerRow) =>
    openEditPlayerForm(player, { ...playerFormSetters, setDialogOpen });
  const reload = () => setReloadKey((value) => value + 1);
  const savePlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void savePlayerRecord({
      saving,
      setSaving,
      leagueId: selectedLeague,
      config,
      teams,
      rosterMax,
      editing,
      name,
      teamId,
      rosterType,
      status,
      notes,
      gender,
      bowlerCategory,
      setDialogOpen,
      resetForm,
      onSaved: reload,
    });
  };
  const saveBulk = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void addPlayerRecordsInBulk({
      saving,
      setSaving,
      leagueId: selectedLeague,
      config,
      teams,
      rosterMax,
      teamId,
      rosterType,
      bulkNames,
      gender,
      bowlerCategory,
      setDialogOpen,
      resetForm,
      onSaved: reload,
    });
  };
  const executePendingAction = () =>
    runPlayerActions({
      pendingAction,
      leagueId: selectedLeague,
      setTeams,
      setArchivedRefreshKey,
      setSelectedIds,
      setPendingAction,
    });

  useEffect(() => {
    let current = true;
    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const result = await getTeamsWithMembersByLeague(selectedLeague);
        if (current) setTeams(result);
      } catch (error) {
        if (current) {
          setTeams([]);
          setLoadError(
            error instanceof Error ? error.message : 'Unable to load players.',
          );
        }
      } finally {
        if (current) setLoading(false);
      }
    };
    void load();
    return () => {
      current = false;
    };
  }, [selectedLeague, reloadKey, setTeams]);

  return {
    selectedLeague,
    config,
    teams,
    setTeams,
    loading,
    loadError,
    query,
    setQuery,
    teamFilter,
    setTeamFilter,
    typeFilter,
    setTypeFilter,
    statusFilter,
    setStatusFilter,
    selectedIds,
    setSelectedIds,
    dialogOpen,
    setDialogOpen,
    editing,
    setEditing,
    name,
    setName,
    teamId,
    setTeamId,
    rosterType,
    setRosterType,
    status,
    setStatus,
    notes,
    setNotes,
    average,
    setAverage,
    gender,
    setGender,
    bowlerCategory,
    setBowlerCategory,
    bulkNames,
    setBulkNames,
    bulkMode,
    setBulkMode,
    saving,
    setSaving,
    pendingAction,
    setPendingAction,
    archivedRefreshKey,
    setArchivedRefreshKey,
    reload,
    players,
    filteredPlayers,
    activeCount,
    gradedCount,
    openCount,
    rosterMax,
    gradedMin,
    openMax,
    openPerWeek,
    threshold,
    minimumPlayers,
    resetForm,
    openAdd,
    openBulkAdd,
    openEdit,
    savePlayer,
    saveBulk,
    executePendingAction,
  };
};

/* Defines a custom hook for managing shared context state. */
export const useCustomHook = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);
  const [loading, setLoading] = useState(false);

  const [userData, setUserData] = useState<User | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);

  /* Landing.tsx state */
  const [showLanding, setShowLanding] = useState(true);
  const [showLearnMore, setShowLearnMore] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);

  /* Login.tsx state */
  const [Username, setUsername] = useState('');
  const [Password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({
    username: '',
    password: '',
  });
  const [signupMode, setSignupMode] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signupNameError, setSignupNameError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');

  /* SelectLeague.tsx */
  const [isLoadingLeagues, setIsLoadingLeagues] = useState(false);
  const [leagueLoadError, setLeagueLoadError] = useState<string | null>(null);
  const [listOfLeaguesByUser, setListOfLeaguesByUser] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [hasBlock, setHasBlock] = useState<boolean>(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [blockCount, setBlockCount] = useState('2');
  const [gamesPerWeek, setGamesPerWeek] = useState('');
  const [startingLane, setStartingLane] = useState('');
  const [totalLanes, setTotalLanes] = useState('');
  const [newLeagueName, setNewLeagueName] = useState('');
  const [selectedLeagueName, setSelectedLeagueName] = useState('');
  const [isLoadingLeagueDetails, setIsLoadingLeagueDetails] = useState(false);
  const [showCreateLeagueDialog, setShowCreateLeagueDialog] = useState(false);
  const [leagueBlockStatus, setLeagueBlockStatus] = useState<
    Record<string, boolean>
  >({});
  const [teamCounts, setTeamCounts] = useState<Record<string, number>>({});
  const [selectedLeagueId, setSelectedLeagueId] = useState<
    string | number | null
  >(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState<ReactNode>('');
  const [confirmAction, setConfirmAction] = useState<
    () => void | Promise<void>
  >(() => () => undefined);
  const [creatingBlocks, setCreatingBlocks] = useState(false);
  const [creatingLeague, setCreatingLeague] = useState(false);
  const [deletingLeague, setDeletingLeague] = useState(false);
  const [playersPerGame, setPlayersPerGame] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [editingLeague, setEditingLeague] = useState<League | null>(null);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<BlockSetupDialogFormValues>({
    ...initialLeagueSetupValues,
    season_name: '2026/27',
    games_per_week: '3',
    players_per_game: '5',
    total_lanes: '32',
    starting_lane: '1',
  });
  const [saveError, setSaveError] = useState('');
  const mainRef = useRef<HTMLElement | null>(null);
  const [savingStep, setSavingStep] = useState(false);
  const [savedSteps, setSavedSteps] = useState<number[]>([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewHasChanges, setPreviewHasChanges] = useState(false);
  const [resumePending, setResumePending] = useState(false);
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
    {},
  );
  const [rejectedInputErrors, setRejectedInputErrors] = useState<
    Record<string, string>
  >({});

  /* Dashboard.tsx */
  const [loadingBlockCount, setLoadingBlockCount] = useState(0);
  const [dashboardLoadError, setDashboardLoadError] = useState<string | null>(
    null,
  );
  const [dashboardReloadKey, setDashboardReloadKey] = useState(0);

  /* Handicap.tsx */
  const [rules, setRules] = useState<HandicapSetting[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkInput, setBulkInput] = useState('');
  const [bulkFileName, setBulkFileName] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [selectedRuleIds, setSelectedRuleIds] = useState<
    Array<string | number>
  >([]);
  const [editingRule, setEditingRule] = useState<HandicapSetting | null>(null);
  const [ruleToDelete, setRuleToDelete] = useState<HandicapSetting | null>(
    null,
  );
  const [average, setAverage] = useState('');
  const [handicap, setHandicap] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [menHandicap, setMenHandicap] = useState('');
  const [womenHandicap, setWomenHandicap] = useState('');
  const [menMaxHandicap, setMenMaxHandicap] = useState('0');
  const [womenMaxHandicap, setWomenMaxHandicap] = useState('0');
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('average');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [ranges, setRanges] = useState<RangeFilters>(emptyRanges);
  const [historyRows, setHistoryRows] = useState<HandicapChangeHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [restoringHistoryId, setRestoringHistoryId] = useState<number | null>(
    null,
  );
  const [backupMenuOpen, setBackupMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [handicapAddMenuOpen, setHandicapAddMenuOpen] = useState(false);
  const [handicapExportMenuOpen, setHandicapExportMenuOpen] = useState(false);
  const [scoreImportDialogOpen, setScoreImportDialogOpen] = useState(false);

  /* Teams.tsx */
  const [newTeamName, setNewTeamName] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [bulkTeamDialogOpen, setBulkTeamDialogOpen] = useState(false);
  const [multipleTeamNames, setMultipleTeamNames] = useState('');
  const [creatingTeams, setCreatingTeams] = useState(false);
  const [deletingTeam, setDeletingTeam] = useState(false);
  const [updatingTeam, setUpdatingTeam] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | number | null>(
    null,
  );
  const [editingTeamName, setEditingTeamName] = useState('');
  const [editingTeamNotes, setEditingTeamNotes] = useState('');
  const [selectedTeams, setSelectedTeams] = useState<Array<string | number>>(
    [],
  );
  const [bulkTeamDeleteMode, setBulkTeamDeleteMode] = useState(false);
  const [deletingPlayer, setDeletingPlayer] = useState(false);
  const [creatingPlayer, setCreatingPlayer] = useState(false);
  const [updatingPlayer, setUpdatingPlayer] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<
    string | number | null
  >(null);
  const [editingPlayerName, setEditingPlayerName] = useState('');
  const [editingPlayerStatus, setEditingPlayerStatus] = useState('');
  const [editingPlayerType, setEditingPlayerType] = useState<
    'regular' | 'substitute'
  >('regular');
  const [editingPlayerNotes, setEditingPlayerNotes] = useState('');
  const [teams, setTeams] = useState<LeagueTeamWithMembers[]>([]);
  const [isLoadingTeams, setIsLoadingTeams] = useState(false);
  const [teamsLoadError, setTeamsLoadError] = useState<string | null>(null);
  const [teamsReloadKey, setTeamsReloadKey] = useState(0);
  const [selectedTeam, setSelectedTeam] = useState<string | number | null>(
    null,
  );
  const [newPlayerName, setNewPlayerName] = useState('');
  const [multiplePlayerNames, setMultiplePlayerNames] = useState('');
  const [playerType, setPlayerType] = useState<'regular' | 'substitute'>(
    'regular',
  );

  const [addMode, setAddMode] = useState<'single' | 'multiple'>('single');
  const [expandedTeams, setExpandedTeams] = useState<Record<string, boolean>>(
    {},
  );
  const [selectedPlayers, setSelectedPlayers] = useState<
    Record<string, Array<string | number>>
  >({});
  const [bulkDeleteMode, setBulkDeleteMode] = useState<Record<string, boolean>>(
    {},
  );
  const [bulkPlayerTypeValue, setBulkPlayerTypeValue] = useState<
    Record<string, 'regular' | 'substitute'>
  >({});
  const [bulkTransferTeamId, setBulkTransferTeamId] = useState<
    Record<string, string>
  >({});
  const [bulkUpdatingPlayers, setBulkUpdatingPlayers] = useState(false);
  const [openTeamMenu, setOpenTeamMenu] = useState<string | null>(null);
  const [pendingDeleteType, setPendingDeleteType] = useState<
    'team' | 'teams' | 'player' | 'players' | null
  >(null);
  const [archivingTeamId, setArchivingTeamId] = useState<
    string | number | null
  >(null);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [archivedTeamsRefreshKey, setArchivedTeamsRefreshKey] = useState(0);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [playerToArchive, setPlayerToArchive] = useState<LeagueMember | null>(
    null,
  );
  const [archivingPlayerId, setArchivingPlayerId] = useState<
    string | number | null
  >(null);
  const [archivedPlayersRefreshKey, setArchivedPlayersRefreshKey] = useState(0);
  const [playersDialogOpen, setPlayersDialogOpen] = useState(false);

  /* Scores.tsx */
  const [scoreBlockNumber, setScoreBlockNumber] = useState<number | null>(
    SCORES_INITIAL_BLOCK_NUMBER,
  );
  const [scoreBlocksData, setScoreBlocksData] = useState<LeagueBlock[]>(
    SCORES_INITIAL_BLOCKS,
  );
  const [weekInScores, setWeekInScores] = useState(SCORES_INITIAL_WEEK);
  const [scores, setScores] = useState<MatchData[]>(SCORES_INITIAL_MATCHES);
  const [weeksAvailable, setWeeksAvailable] =
    useState<number[]>(SCORES_INITIAL_WEEKS);
  const [activePlayers, setActivePlayers] = useState(
    SCORES_INITIAL_ACTIVE_PLAYERS,
  );
  const [selectedPlayerDropdown, setSelectedPlayerDropdown] = useState(
    SCORES_INITIAL_PLAYER_DROPDOWNS,
  );
  const [playerScores, setPlayerScores] = useState(
    SCORES_INITIAL_PLAYER_SCORES,
  );
  const [savedMatches, setSavedMatches] = useState(
    SCORES_INITIAL_SAVED_MATCHES,
  );
  const [isLoadingScores, setIsLoadingScores] = useState(
    SCORES_INITIAL_LOADING,
  );
  const [scoresLoadError, setScoresLoadError] = useState(
    SCORES_INITIAL_LOAD_ERROR,
  );
  const [scorePlayerDialogOpen, setScorePlayerDialogOpen] = useState(
    SCORES_INITIAL_PLAYER_DIALOG_OPEN,
  );
  const [scorePlayerTeamId, setScorePlayerTeamId] = useState(
    SCORES_INITIAL_PLAYER_TEAM_ID,
  );
  const [scorePlayerName, setScorePlayerName] = useState(
    SCORES_INITIAL_PLAYER_NAME,
  );
  const [scorePlayerType, setScorePlayerType] = useState<
    'regular' | 'substitute'
  >(SCORES_INITIAL_PLAYER_TYPE);
  const [scorePlayerGender, setScorePlayerGender] = useState(
    SCORES_INITIAL_PLAYER_GENDER,
  );
  const [isCreatingScorePlayer, setIsCreatingScorePlayer] = useState(
    SCORES_INITIAL_PLAYER_CREATING,
  );
  const [scoreHandicapSettings, setScoreHandicapSettings] = useState<
    HandicapSetting[]
  >(SCORES_INITIAL_HANDICAP_SETTINGS);
  const [scoresRefreshKey, setScoresRefreshKey] = useState(0);
  const [weekStatuses, setWeekStatuses] = useState<
    Record<number, 'complete' | 'partial' | 'needed'>
  >({});
  const [savingMatchIndex, setSavingMatchIndex] = useState<number | null>(null);
  const [savingMatchButtonKey, setSavingMatchButtonKey] = useState<
    string | null
  >(null);

  /* Timetable.tsx */
  const [blocksData, setBlocksData] = useState<LeagueBlock[]>(
    TIMETABLE_EMPTY_BLOCKS,
  );
  const [blockNumber, setBlockNumber] = useState<number | null>(
    TIMETABLE_INITIAL_BLOCK_NUMBER,
  );
  const [timetableTeams, setTimetableTeams] = useState<LeagueTeam[]>(
    TIMETABLE_EMPTY_TEAMS,
  );
  const [lanes, setLanes] = useState<Lane[]>(TIMETABLE_EMPTY_LANES);
  const [matches, setMatches] = useState<MatchesByBlock>(
    TIMETABLE_EMPTY_MATCHES,
  );
  const [usedTeams, setUsedTeams] = useState<string[]>(
    TIMETABLE_EMPTY_USED_RESOURCES,
  );
  const [usedLanes, setUsedLanes] = useState<string[]>(
    TIMETABLE_EMPTY_USED_RESOURCES,
  );
  const [team1, setTeam1] = useState(TIMETABLE_INITIAL_MATCH_FORM.team1);
  const [team2, setTeam2] = useState(TIMETABLE_INITIAL_MATCH_FORM.team2);
  const [week, setWeek] = useState(TIMETABLE_INITIAL_MATCH_FORM.week);
  const [scheduledDate, setScheduledDate] = useState(
    TIMETABLE_INITIAL_MATCH_FORM.scheduledDate,
  );
  const [scheduleType, setScheduleType] = useState<
    'regular' | 'pre_bowl' | 'post_bowl'
  >(TIMETABLE_INITIAL_MATCH_FORM.scheduleType);
  const [selectedLane, setSelectedLane] = useState(
    TIMETABLE_INITIAL_MATCH_FORM.lane,
  );
  const [filterWeek, setFilterWeek] = useState<string>(
    TIMETABLE_INITIAL_FILTERS.week,
  );
  const [filterTeam, setFilterTeam] = useState<string>(
    TIMETABLE_INITIAL_FILTERS.team,
  );
  const [filterStatus, setFilterStatus] = useState<string>(
    TIMETABLE_INITIAL_FILTERS.status,
  );
  const [isLoadingTimetable, setIsLoadingTimetable] = useState(false);
  const [timetableLoadError, setTimetableLoadError] = useState<string | null>(
    TIMETABLE_INITIAL_LOAD_ERROR,
  );
  const [timetableReloadKey, setTimetableReloadKey] = useState(0);
  const [creatingMatch, setCreatingMatch] = useState(
    TIMETABLE_INITIAL_CREATING_MATCH,
  );
  const [deletingMatch, setDeletingMatch] = useState(
    TIMETABLE_INITIAL_DELETING_MATCH,
  );
  const [selectedMatchIds, setSelectedMatchIds] = useState<
    Array<string | number>
  >(TIMETABLE_INITIAL_SELECTED_IDS);
  const [deleteDialogMatchId, setDeleteDialogMatchId] = useState<
    string | number | null
  >(TIMETABLE_INITIAL_DELETE_DIALOG_MATCH_ID);
  const [editingMatchId, setEditingMatchId] = useState<string | number | null>(
    TIMETABLE_INITIAL_EDITING_MATCH_ID,
  );
  const [editedSessionDate, setEditedSessionDate] = useState(
    TIMETABLE_INITIAL_SESSION_DATE,
  );
  const [savingSessionDate, setSavingSessionDate] = useState(
    TIMETABLE_INITIAL_SAVING_SESSION_DATE,
  );
  const [timetableImportState, setTimetableImportState] = useState(
    TIMETABLE_INITIAL_IMPORT_STATE,
  );

  /* Stores the session expiration timer reference. */
  const sessionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Checks whether the authenticated user needs to set up a league. */
  // const needsLeagueSetup =
  //   isAuthenticated && !isLoadingLeagues && listOfLeaguesByUser.length === 0;

  /* Fetches the user's leagues and handles loading and error states. */
  const loadLeagues = async (userId: string | number) => {
    setIsLoadingLeagues(true);
    setLeagueLoadError(null);
    try {
      setListOfLeaguesByUser(await getLeaguesByUser(userId));
    } catch (err) {
      setListOfLeaguesByUser([]);
      setLeagueLoadError(
        err instanceof Error ? err.message : 'Unable to load leagues.',
      );
    } finally {
      setIsLoadingLeagues(false);
    }
  };

  /* Starts the session expiration timer and clears session data when expired. */
  const startSessionTimer = (expiresAt = Date.now() + 8 * 60 * 60 * 1000) => {
    if (sessionTimer.current) clearTimeout(sessionTimer.current);
    const remainingSessionTime = Math.max(0, expiresAt - Date.now());
    sessionStorage.setItem('bowling-auth-expires-at', String(expiresAt));
    sessionTimer.current = setTimeout(() => {
      setSessionExpired(true);
      setIsAuthenticated(false);
      setUserData(null);
      setListOfLeaguesByUser([]);
      setLeagueLoadError(null);
      setSelectedLeague(null);
      sessionStorage.removeItem('bowling-auth');
      sessionStorage.removeItem('bowling-user-data');
      sessionStorage.removeItem('bowling-auth-expires-at');
      sessionStorage.removeItem('bowling-previously-selected-league');
    }, remainingSessionTime);
  };

  /* Logs in the user, initializes the session, and loads their leagues. */
  const login = async (
    username: string,
    password: string,
  ): Promise<boolean> => {
    const user = await loginUser(username, password);

    if (!user) return false;

    setSessionExpired(false);
    setIsAuthenticated(true);
    setUserData(user);
    sessionStorage.setItem('bowling-auth', 'true');
    sessionStorage.setItem('bowling-user-data', JSON.stringify(user));
    startSessionTimer();
    await loadLeagues(user.id);

    return true;
  };

  /* Retries loading leagues for the current user. */
  const retryLoadLeagues = async () => {
    if (userData) await loadLeagues(userData.id);
  };

  /* Restores the user's session and previously selected league on app load. */
  useEffect(() => {
    const storedAuth = sessionStorage.getItem('bowling-auth') === 'true';
    const storedUserData = sessionStorage.getItem('bowling-user-data');
    const expiresAt = Number(sessionStorage.getItem('bowling-auth-expires-at'));

    if (storedAuth && storedUserData && expiresAt > Date.now()) {
      try {
        const parsedUserData = JSON.parse(storedUserData) as User;
        setIsAuthenticated(true);
        setUserData(parsedUserData);
        startSessionTimer(expiresAt);
        void loadLeagues(parsedUserData.id);
      } catch {
        clearBowlingSessionStorage();
        setIsAuthenticated(false);
        setUserData(null);
        setSelectedLeague(null);
      }
    } else if (storedAuth || storedUserData) {
      clearBowlingSessionStorage();
      setSessionExpired(true);
      setIsAuthenticated(false);
      setUserData(null);
      setSelectedLeague(null);
    }

    return () => {
      if (sessionTimer.current) {
        clearTimeout(sessionTimer.current);
      }
    };
  }, []);

  /* Validates the previously selected league after the user's leagues load. */
  useEffect(() => {
    if (!isAuthenticated || isLoadingLeagues || leagueLoadError !== null) {
      return;
    }

    const storedLeagueId = sessionStorage.getItem(
      'bowling-previously-selected-league',
    );

    if (!storedLeagueId) return;

    const storedLeague = listOfLeaguesByUser.find(
      (league) => String(league.id) === storedLeagueId,
    );

    if (!storedLeague) {
      sessionStorage.removeItem('bowling-previously-selected-league');
      setSelectedLeague(null);
      return;
    }

    setSelectedLeague(String(storedLeague.id));
  }, [isAuthenticated, isLoadingLeagues, leagueLoadError, listOfLeaguesByUser]);

  /* Logs out the user and clears session data. */
  const logout = () => {
    if (sessionTimer.current) clearTimeout(sessionTimer.current);
    setSessionExpired(false);
    setIsAuthenticated(false);
    setUserData(null);
    setListOfLeaguesByUser([]);
    setLeagueLoadError(null);
    setIsLoadingLeagues(false);
    setSelectedLeague(null);
    setUsername('');
    setPassword('');
    clearBowlingSessionStorage();
  };

  /* Selects a league and checks whether it has blocks. */
  const selectLeague = async (league: {
    id: string | number;
    hasBlocks?: boolean;
  }) => {
    const hasBlock =
      league.hasBlocks ?? (await checkIfLeagueHasBlocks(league.id));
    const leagueId = String(league.id);

    setHasBlock(hasBlock);

    if (hasBlock) {
      setDashboardData(null);
      setIsLoadingSkeleton(true);
      setSelectedLeague(leagueId);
      sessionStorage.setItem('bowling-previously-selected-league', leagueId);
    }

    return hasBlock;
  };

  /* Resets the selected league to allow the user to choose another league. */
  const changeLeague = () => {
    setSelectedLeague(null);
    sessionStorage.removeItem('bowling-previously-selected-league');
  };

  return {
    isAuthenticated,
    setIsAuthenticated,
    sessionExpired,
    setSessionExpired,
    retryLoadLeagues,
    currentPage,
    setCurrentPage,
    mobileMenuOpen,
    setMobileMenuOpen,
    isLoadingSkeleton,
    setIsLoadingSkeleton,
    loading,
    setLoading,
    userData,
    setUserData,
    dashboardData,
    setDashboardData,
    dialogOpen,
    setDialogOpen,
    deleteDialogOpen,
    setDeleteDialogOpen,
    bulkDeleteDialogOpen,
    setBulkDeleteDialogOpen,
    changeLeague,
    selectLeague,

    /* Landing.tsx */
    showLanding,
    setShowLanding,
    showLearnMore,
    setShowLearnMore,
    openFaq,
    setOpenFaq,
    hoveredFeature,
    setHoveredFeature,

    /* Login.tsx */
    login,
    logout,
    Username,
    setUsername,
    Password,
    setPassword,
    showPassword,
    setShowPassword,
    fieldErrors,
    setFieldErrors,
    signupMode,
    setSignupMode,
    signupName,
    setSignupName,
    confirmPassword,
    setConfirmPassword,
    signupNameError,
    setSignupNameError,
    confirmPasswordError,
    setConfirmPasswordError,

    /* SelectLeague.tsx */
    isLoadingLeagues,
    setIsLoadingLeagues,
    listOfLeaguesByUser,
    setListOfLeaguesByUser,
    leagueLoadError,
    setLeagueLoadError,
    selectedLeague,
    setSelectedLeague,
    hasBlock,
    setHasBlock,
    selectedLeagueName,
    setSelectedLeagueName,
    showBlockDialog,
    setShowBlockDialog,
    blockCount,
    setBlockCount,
    gamesPerWeek,
    setGamesPerWeek,
    startingLane,
    setStartingLane,
    totalLanes,
    setTotalLanes,
    newLeagueName,
    setNewLeagueName,
    isLoadingLeagueDetails,
    setIsLoadingLeagueDetails,
    showCreateLeagueDialog,
    setShowCreateLeagueDialog,
    leagueBlockStatus,
    setLeagueBlockStatus,
    teamCounts,
    setTeamCounts,
    selectedLeagueId,
    setSelectedLeagueId,
    confirmOpen,
    setConfirmOpen,
    confirmMessage,
    setConfirmMessage,
    confirmAction,
    setConfirmAction,
    creatingBlocks,
    setCreatingBlocks,
    creatingLeague,
    setCreatingLeague,
    deletingLeague,
    setDeletingLeague,
    playersPerGame,
    setPlayersPerGame,
    searchQuery,
    setSearchQuery,
    sortOrder,
    setSortOrder,
    editingLeague,
    setEditingLeague,
    step,
    setStep,
    values,
    setValues,
    saveError,
    setSaveError,
    mainRef,
    savingStep,
    setSavingStep,
    savedSteps,
    setSavedSteps,
    previewMode,
    setPreviewMode,
    previewHasChanges,
    setPreviewHasChanges,
    resumePending,
    setResumePending,
    touchedFields,
    setTouchedFields,
    rejectedInputErrors,
    setRejectedInputErrors,

    /* Dashboard.tsx */
    loadingBlockCount,
    setLoadingBlockCount,
    dashboardLoadError,
    setDashboardLoadError,
    dashboardReloadKey,
    setDashboardReloadKey,
    retryDashboard: () => setDashboardReloadKey((key) => key + 1),

    /* Handicap.tsx */
    rules,
    setRules,
    isLoading,
    setIsLoading,
    loadError,
    setLoadError,
    bulkDialogOpen,
    setBulkDialogOpen,
    bulkInput,
    setBulkInput,
    bulkFileName,
    setBulkFileName,
    bulkError,
    setBulkError,
    selectedRuleIds,
    setSelectedRuleIds,
    editingRule,
    setEditingRule,
    ruleToDelete,
    setRuleToDelete,
    average,
    setAverage,
    handicap,
    setHandicap,
    isSaving,
    setIsSaving,
    menHandicap,
    setMenHandicap,
    womenHandicap,
    setWomenHandicap,
    menMaxHandicap,
    setMenMaxHandicap,
    womenMaxHandicap,
    setWomenMaxHandicap,
    isSavingConfig,
    setIsSavingConfig,
    search,
    setSearch,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    ranges,
    setRanges,
    historyRows,
    setHistoryRows,
    historyLoading,
    setHistoryLoading,
    historyError,
    setHistoryError,
    restoringHistoryId,
    setRestoringHistoryId,
    backupMenuOpen,
    setBackupMenuOpen,
    addMenuOpen,
    setAddMenuOpen,
    handicapAddMenuOpen,
    setHandicapAddMenuOpen,
    handicapExportMenuOpen,
    setHandicapExportMenuOpen,
    scoreImportDialogOpen,
    setScoreImportDialogOpen,

    /* Teams.tsx */
    newTeamName,
    setNewTeamName,
    creatingTeam,
    setCreatingTeam,
    deletingTeam,
    setDeletingTeam,
    updatingTeam,
    setUpdatingTeam,
    editingTeamId,
    setEditingTeamId,
    editingTeamName,
    setEditingTeamName,
    editingTeamNotes,
    setEditingTeamNotes,
    selectedTeams,
    setSelectedTeams,
    bulkTeamDeleteMode,
    setBulkTeamDeleteMode,
    deletingPlayer,
    setDeletingPlayer,
    creatingPlayer,
    setCreatingPlayer,
    updatingPlayer,
    setUpdatingPlayer,
    editingPlayerId,
    setEditingPlayerId,
    editingPlayerName,
    setEditingPlayerName,
    editingPlayerStatus,
    setEditingPlayerStatus,
    editingPlayerType,
    setEditingPlayerType,
    editingPlayerNotes,
    setEditingPlayerNotes,
    teams,
    setTeams,
    isLoadingTeams,
    setIsLoadingTeams,
    teamsLoadError,
    setTeamsLoadError,
    teamsReloadKey,
    retryTeams: () => setTeamsReloadKey((key) => key + 1),
    selectedTeam,
    setSelectedTeam,
    newPlayerName,
    setNewPlayerName,
    multiplePlayerNames,
    setMultiplePlayerNames,
    playerType,
    setPlayerType,
    addMode,
    setAddMode,
    expandedTeams,
    setExpandedTeams,
    selectedPlayers,
    setSelectedPlayers,
    bulkDeleteMode,
    setBulkDeleteMode,
    bulkPlayerTypeValue,
    setBulkPlayerTypeValue,
    bulkTransferTeamId,
    setBulkTransferTeamId,
    bulkUpdatingPlayers,
    setBulkUpdatingPlayers,
    openTeamMenu,
    setOpenTeamMenu,
    pendingDeleteType,
    setPendingDeleteType,
    bulkTeamDialogOpen,
    setBulkTeamDialogOpen,
    multipleTeamNames,
    setMultipleTeamNames,
    creatingTeams,
    setCreatingTeams,
    archivingTeamId,
    setArchivingTeamId,
    archiveDialogOpen,
    setArchiveDialogOpen,
    archivedTeamsRefreshKey,
    setArchivedTeamsRefreshKey,
    archiveError,
    setArchiveError,
    playerToArchive,
    setPlayerToArchive,
    archivingPlayerId,
    setArchivingPlayerId,
    archivedPlayersRefreshKey,
    setArchivedPlayersRefreshKey,
    playersDialogOpen,
    setPlayersDialogOpen,

    /* Scores.tsx */
    scoreBlockNumber,
    setScoreBlockNumber,
    scoreBlocksData,
    setScoreBlocksData,
    weekInScores,
    setWeekInScores,
    scores,
    setScores,
    weeksAvailable,
    setWeeksAvailable,
    activePlayers,
    setActivePlayers,
    selectedPlayerDropdown,
    setSelectedPlayerDropdown,
    playerScores,
    setPlayerScores,
    savedMatches,
    setSavedMatches,
    isLoadingScores,
    setIsLoadingScores,
    scoresLoadError,
    setScoresLoadError,
    scorePlayerDialogOpen,
    setScorePlayerDialogOpen,
    scorePlayerTeamId,
    setScorePlayerTeamId,
    scorePlayerName,
    setScorePlayerName,
    scorePlayerType,
    setScorePlayerType,
    scorePlayerGender,
    setScorePlayerGender,
    isCreatingScorePlayer,
    setIsCreatingScorePlayer,
    scoreHandicapSettings,
    setScoreHandicapSettings,
    scoresRefreshKey,
    setScoresRefreshKey,
    weekStatuses,
    setWeekStatuses,
    savingMatchIndex,
    setSavingMatchIndex,
    savingMatchButtonKey,
    setSavingMatchButtonKey,

    /* Timetable.tsx */
    blocksData,
    setBlocksData,
    blockNumber,
    setBlockNumber,
    timetableTeams,
    setTimetableTeams,
    lanes,
    setLanes,
    matches,
    setMatches,
    usedTeams,
    setUsedTeams,
    usedLanes,
    setUsedLanes,
    team1,
    setTeam1,
    team2,
    setTeam2,
    week,
    setWeek,
    scheduledDate,
    setScheduledDate,
    scheduleType,
    setScheduleType,
    selectedLane,
    setSelectedLane,
    filterWeek,
    setFilterWeek,
    filterTeam,
    setFilterTeam,
    filterStatus,
    setFilterStatus,
    isLoadingTimetable,
    setIsLoadingTimetable,
    timetableLoadError,
    setTimetableLoadError,
    timetableReloadKey,
    retryTimetable: () => setTimetableReloadKey((key) => key + 1),
    creatingMatch,
    setCreatingMatch,
    deletingMatch,
    setDeletingMatch,
    selectedMatchIds,
    setSelectedMatchIds,
    deleteDialogMatchId,
    setDeleteDialogMatchId,
    editingMatchId,
    setEditingMatchId,
    editedSessionDate,
    setEditedSessionDate,
    savingSessionDate,
    setSavingSessionDate,
    timetableImportState,
    setTimetableImportState,
  };
};

export const useTeamActivityPanel = () => {
  const [activities, setActivities] = useState<TeamActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

  return {
    activities,
    setActivities,
    loading,
    setLoading,
    error,
    setError,
    expanded,
    setExpanded,
  };
};

export const useAddMatch = () => {
  const [keepWeekForFuture, setKeepWeekForFuture] = useState(false);

  return {
    keepWeekForFuture,
    setKeepWeekForFuture,
  };
};
