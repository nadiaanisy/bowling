import {
  Trophy,
  Plus,
  FolderOpen,
  Loader2
} from 'lucide-react';
import {
  Card,
  CardContent
} from '../../components/card';
import type React from 'react';
import { useMemo } from 'react';
import SearchSort from './SearchSort';
import { motion } from 'motion/react';
import { LeagueCard } from './LeagueCard';
import { UseHook } from '../../utils/hooks';
import { League } from '../../utils/interfaces';
import { Button } from '../../components/button';
import { Skeleton } from '../../components/skeleton';
import { handleLeagueSelect } from '../../utils/functions/handlers/LeagueSelect';
import { handleDeleteLeague } from '../../utils/functions/handlers/DeleteLeague';
import { handleLeagueBlockSetup } from '../../utils/functions/handlers/LeagueBlockSetup';

interface ListProps {
  leagues: League[];
  isLoadingLeagues: boolean;
  isLoadingLeagueDetails: boolean;
  leagueLoadError?: string | null;
  leagueBlockStatus: Record<string | number, boolean>;
  teamCounts: Record<string | number, number>;
  selectLeague: (league: {
    id: string | number;
    hasBlocks?: boolean;
  }) => Promise<boolean>;
  retryLoadLeagues: () => Promise<unknown> | void;
  logout: () => void;
  onLeagueOpened?: () => void;
  setShowCreateLeagueDialog: (value: boolean) => void;
  setSelectedLeagueId: (value: string | number | null) => void;
  setSelectedLeagueName: (value: string) => void;
  setShowBlockDialog: (value: boolean) => void;
  setListOfLeaguesByUser: React.Dispatch<React.SetStateAction<League[]>>;
  setLeagueBlockStatus: React.Dispatch<
    React.SetStateAction<Record<string | number, boolean>>
  >;
  setTeamCounts: React.Dispatch<
    React.SetStateAction<Record<string | number, number>>
  >;
  setConfirmMessage: (value: React.ReactNode) => void;
  setConfirmAction: React.Dispatch<
    React.SetStateAction<() => void | Promise<void>>
  >;
  setConfirmOpen: (value: boolean) => void;
  setEditingLeague: (league: League | null) => void;
  setNewLeagueName: (name: string) => void;
}

export default function List({
  leagues,
  isLoadingLeagues,
  isLoadingLeagueDetails,
  leagueLoadError,
  leagueBlockStatus,
  teamCounts,
  selectLeague,
  retryLoadLeagues,
  logout,
  onLeagueOpened,
  setShowCreateLeagueDialog,
  setSelectedLeagueId,
  setSelectedLeagueName,
  setShowBlockDialog,
  setListOfLeaguesByUser,
  setLeagueBlockStatus,
  setTeamCounts,
  setConfirmMessage,
  setConfirmAction,
  setConfirmOpen,
  setEditingLeague,
  setNewLeagueName,
}: ListProps) {
  const { t, searchQuery, setSearchQuery, sortOrder, setSortOrder } = UseHook();

  const filteredLeagues = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    return [...leagues]
      .filter((league) =>
        (league.name ?? '').toLocaleLowerCase().includes(query),
      )
      .sort((a, b) => {
        const comparison = (a.name ?? '').localeCompare(
          b.name ?? '',
          undefined,
          { sensitivity: 'base' },
        );

        return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [leagues, searchQuery, sortOrder]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-lg mx-auto"
    >
      {/* Title */}
      <div className="text-center mb-10 space-y-3">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 200,
            delay: 0.1,
          }}
          className="mx-auto w-fit"
        >
          <div className="relative inline-block">
            <div className="absolute inset-0 blur-xl bg-primary/40 rounded-full" />

            <div className="relative bg-gradient-to-br from-purple-500 to-pink-500 p-4 rounded-2xl">
              <Trophy className="h-10 w-10 text-white" />
            </div>
          </div>
        </motion.div>

        <h2 className="text-3xl font-bold gradient-text">
          {leagueLoadError
            ? t('COMMON.LEAGUE_LIST.UNABLE_TO_LOAD')
            : isLoadingLeagues
              ? t('COMMON.LEAGUE_LIST.LOADING')
              : leagues.length === 0
                ? t('COMMON.LEAGUE_LIST.NO_LEAGUES')
                : t('COMMON.LEAGUE_LIST.SELECT')}
        </h2>

        <p className="text-muted-foreground">
          {leagueLoadError
            ? t('COMMON.LEAGUE_LIST.UNABLE_TO_LOAD_DESCRIPTION')
            : isLoadingLeagues
              ? t('COMMON.LEAGUE_LIST.FETCHING')
              : leagues.length === 0
                ? t('COMMON.LEAGUE_LIST.EMPTY_DESCRIPTION')
                : t('COMMON.LEAGUE_LIST.CHOOSE_LEAGUE')}
        </p>
      </div>

      {/* Error */}
      {leagueLoadError ? (
        <Card className="glass border-border/50">
          <CardContent className="py-12 flex flex-col items-center gap-5 text-center">
            <p className="text-sm text-destructive" role="alert">
              {leagueLoadError}
            </p>

            <div className="flex flex-wrap justify-center gap-3">
              <Button
                onClick={() => void retryLoadLeagues()}
                disabled={isLoadingLeagues}
              >
                {isLoadingLeagues ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('COMMON.LEAGUE_LIST.LOADING')}
                  </>
                ) : (
                  t('COMMON.RETRY')
                )}
              </Button>

              <Button variant="outline" onClick={logout}>
                {t('COMMON.SIGN_OUT')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : leagues.length === 0 && !isLoadingLeagues ? (
        /* Empty */
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.95,
          }}
          animate={{
            opacity: 1,
            scale: 1,
          }}
          transition={{ delay: 0.2 }}
        >
          <Card className="glass border-border/50 border-dashed">
            <CardContent className="py-16 flex flex-col items-center gap-6 text-center">
              <div className="p-5 rounded-2xl bg-muted/30 border border-border/50">
                <FolderOpen className="h-12 w-12 text-muted-foreground" />
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-lg">
                  {t('COMMON.LEAGUE_LIST.EMPTY_TITLE')}
                </p>

                <p className="text-sm text-muted-foreground max-w-xs">
                  {t('COMMON.LEAGUE_LIST.EMPTY_DESCRIPTION')}
                </p>
              </div>

              <Button
                size="lg"
                onClick={() => {
                  setEditingLeague(null);
                  setNewLeagueName('');
                  setShowCreateLeagueDialog(true);
                }}
                className="gap-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-purple-500/30"
              >
                <Plus className="h-5 w-5" />
                {t('COMMON.LEAGUE_LIST.CREATE_FIRST')}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        /* League content */
        <>
          {isLoadingLeagues || isLoadingLeagueDetails ? (
            <LeagueLoadingState leagues={leagues} />
          ) : (
            <>
              <SearchSort
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
              />

              {filteredLeagues.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t('COMMON.LEAGUE_LIST.NO_MATCH')}
                </p>
              ) : (
                <div
                  className={`space-y-4 ${
                    filteredLeagues.length > 3
                      ? 'max-h-[28rem] overflow-y-auto pr-2'
                      : ''
                  }`}
                >
                  {filteredLeagues.map((league, index) => (
                    <LeagueCard
                      key={league.id}
                      league={league}
                      hasBlocks={leagueBlockStatus[league.id] ?? false}
                      teamCount={teamCounts[league.id] ?? 0}
                      index={index}
                      onOpen={() => {
                        onLeagueOpened?.();

                        handleLeagueSelect(
                          league.id,
                          league.name,
                          leagueBlockStatus[league.id] ?? false,
                          selectLeague,
                          setSelectedLeagueId,
                          setSelectedLeagueName,
                        );
                      }}
                      onSetupBlocks={() =>
                        handleLeagueBlockSetup(
                          league.id,
                          league.name,
                          false,
                          selectLeague,
                          setSelectedLeagueId,
                          setSelectedLeagueName,
                          setShowBlockDialog,
                          t,
                        )
                      }
                      onDelete={() =>
                        handleDeleteLeague(
                          league.id,
                          league.name,
                          setListOfLeaguesByUser,
                          setLeagueBlockStatus,
                          setTeamCounts,
                          setConfirmMessage,
                          setConfirmAction,
                          setConfirmOpen,
                          t,
                        )
                      }
                      onEdit={() => {
                        setEditingLeague(league);
                        setNewLeagueName(league.name ?? '');
                        setShowCreateLeagueDialog(true);
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
          {/* Add another league */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6"
          >
            <Button
              variant="outline"
              className="w-full gap-2 glass border-dashed border-border/50 text-muted-foreground hover:text-foreground hover:border-primary/40"
              onClick={() => {
                setEditingLeague(null);
                setNewLeagueName('');
                setShowCreateLeagueDialog(true);
              }}
            >
              <Plus className="h-4 w-4" />
              {t('COMMON.LEAGUE_LIST.ADD_ANOTHER')}
            </Button>
          </motion.div>
        </>
      )}

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7 }}
        className="text-center text-xs text-muted-foreground mt-8"
      >
        {leagues.length > 0 && t('COMMON.LEAGUE_LIST.SWITCH_INFO')}
      </motion.p>
    </motion.div>
  );
}

function LeagueLoadingState({ leagues }: { leagues: League[] }) {
  const loadingLeagues =
    leagues.length > 0 ? leagues : [{ id: 'loading', name: '' }];

  return (
    <div
      className={`space-y-4 ${
        leagues.length > 3 ? 'max-h-[28rem] overflow-y-auto pr-2' : ''
      }`}
    >
      {loadingLeagues.map((league) => (
        <Card key={league.id} className="glass border-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <Skeleton className="h-12 w-12 flex-shrink-0 rounded-xl" />

                <div className="space-y-2 min-w-0">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48 max-w-full" />
                </div>
              </div>

              <Skeleton className="h-9 w-20 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
