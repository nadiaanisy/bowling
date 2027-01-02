import {
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  DashboardData,
  HandicapChangeHistory,
  HandicapSetting,
  League,
  User,
} from './interfaces';
import i18n from './i18n';
import {
  emptyRanges,
  RangeFilters,
  SortDirection,
  SortField,
} from './constants/handicap';
import { t } from './translation';
import { Context } from './provider';
import { UserLogin } from './api/UserLogin';
import { BlockSetupDialogFormValues } from './type';
import { GetLeaguesByUser } from './api/Get-LeaguesByUser';
import { initialLeagueSetupValues } from './constants/league';
import { CheckIfLeagueHasBlocks } from './api/checkIfLeagueHasBlocks';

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

export const useInitialHook = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);

  const [userData, setUserData] = useState<User | null>(null);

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
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [selectedLeagueName, setSelectedLeagueName] = useState('');
  const [isLoadingLeagues, setIsLoadingLeagues] = useState(false);
  const [leagueLoadError, setLeagueLoadError] = useState<string | null>(null);
  const [listOfLeaguesByUser, setListOfLeaguesByUser] = useState<League[]>([]);
  const [hasBlock, setHasBlock] = useState<boolean>(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [blockCount, setBlockCount] = useState('2');
  const [gamesPerWeek, setGamesPerWeek] = useState('');
  const [startingLane, setStartingLane] = useState('');
  const [totalLanes, setTotalLanes] = useState('');
  const [newLeagueName, setNewLeagueName] = useState('');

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
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null,
  );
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
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkEditMenValue, setBulkEditMenValue] = useState('');
  const [bulkEditWomenValue, setBulkEditWomenValue] = useState('');
  const [bulkEditError, setBulkEditError] = useState('');
  const [backupMenuOpen, setBackupMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [handicapAddMenuOpen, setHandicapAddMenuOpen] = useState(false);
  const [handicapExportMenuOpen, setHandicapExportMenuOpen] = useState(false);
  const [scoreImportDialogOpen, setScoreImportDialogOpen] = useState(false);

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
      setListOfLeaguesByUser(await GetLeaguesByUser(userId));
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
    const user = await UserLogin(username, password);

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

  /* Resets the selected league to allow the user to choose another league. */
  const changeLeague = () => {
    setSelectedLeague(null);
    sessionStorage.removeItem('bowling-previously-selected-league');
  };

  const currentLanguage = useSyncExternalStore(
    (callback) => {
      i18n.on('languageChanged', callback);

      return () => {
        i18n.off('languageChanged', callback);
      };
    },
    () => i18n.resolvedLanguage || i18n.language,
    () => i18n.resolvedLanguage || i18n.language,
  );

  /* Selects a league and checks whether it has blocks. */
  const selectLeague = async (league: {
    id: string | number;
    hasBlocks?: boolean;
  }) => {
    const hasBlock =
      league.hasBlocks ?? (await CheckIfLeagueHasBlocks(league.id));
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

  return {
    t,
    currentLanguage,
    isAuthenticated,
    setIsAuthenticated,
    sessionExpired,
    setSessionExpired,
    languageMenuOpen,
    setLanguageMenuOpen,
    currentPage,
    setCurrentPage,
    mobileMenuOpen,
    setMobileMenuOpen,
    userData,
    setUserData,
    dashboardData,
    setDashboardData,
    isLoadingSkeleton,
    setIsLoadingSkeleton,
    loading,
    setLoading,
    loadingBlockCount,
    setLoadingBlockCount,
    dashboardLoadError,
    setDashboardLoadError,
    dashboardReloadKey,
    retryDashboard: () => setDashboardReloadKey((key) => key + 1),
    showLanding,
    setShowLanding,
    hoveredFeature,
    setHoveredFeature,
    showLearnMore,
    setShowLearnMore,
    openFaq,
    setOpenFaq,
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
    selectedLeague,
    setSelectedLeague,
    selectedLeagueName,
    setSelectedLeagueName,
    hasBlock,
    setHasBlock,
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
    listOfLeaguesByUser,
    setListOfLeaguesByUser,
    isLoadingLeagues,
    setIsLoadingLeagues,
    leagueLoadError,
    setLeagueLoadError,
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
    menHandicap,
    setMenHandicap,
    womenHandicap,
    setWomenHandicap,
    isSaving,
    setIsSaving,
    dialogOpen,
    setDialogOpen,
    deleteDialogOpen,
    setDeleteDialogOpen,
    bulkDeleteDialogOpen,
    setBulkDeleteDialogOpen,
    menMaxHandicap,
    setMenMaxHandicap,
    womenMaxHandicap,
    setWomenMaxHandicap,
    isSavingConfig,
    setIsSavingConfig,
    bulkFileName,
    setBulkFileName,
    bulkEditOpen,
    setBulkEditOpen,
    bulkEditMenValue,
    setBulkEditMenValue,
    bulkEditWomenValue,
    setBulkEditWomenValue,
    bulkEditError,
    setBulkEditError,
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

    mainRef,
    retryLoadLeagues,
    selectLeague,
    changeLeague,
    logout,
    login,
  };
};
