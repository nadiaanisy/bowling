import {
  Activity,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  CircleUserRound,
  Layers3,
  RefreshCw,
  Target,
  UsersRound,
} from 'lucide-react';
import {
  DashboardBlockProgress,
  DashboardSummaryCard
} from './DashboardCards';
import {
  Card,
  CardContent
} from '../../components/card';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { UseHook } from '../../utils/hooks';
import { SharedHeader } from '../SharedHeader';
import { Button } from '../../components/button';
import { formatAverage } from '../../utils/functions/formatAverage';
import { readSetupValue } from '../../utils/functions/readSetupValue';
import { DEFAULT_MATCHES_PER_WEEK } from '../../utils/constants/dashboard';
import { getLeagueDayTranslationKey } from '../../utils/functions/leagueDay';
import { getDashboardDataByLeagueId } from '../../utils/api/getDashboardDataByLeagueId';

export default function Dashboard() {
  const {
    t,
    isLoadingSkeleton,
    dashboardData,
    setIsLoadingSkeleton,
    setDashboardData,
    selectedLeague,
    listOfLeaguesByUser,
    loadingBlockCount,
    setLoadingBlockCount,
    dashboardLoadError,
    setDashboardLoadError,
    dashboardReloadKey,
    retryDashboard,
    selectedLeagueName,
    setCurrentPage,
  } = UseHook();

  const selectedLeagueRecord = listOfLeaguesByUser.find(
    (league) => String(league.id) === String(selectedLeague),
  );

  const setup = selectedLeagueRecord?.setup_config ?? {};
  const totalBlocks = dashboardData?.total_blocks ?? 0;
  const matchesPerWeek =
    dashboardData?.average_matches_per_week || DEFAULT_MATCHES_PER_WEEK;
  const totalTeams = dashboardData?.total_teams ?? 0;
  const totalPlayers = dashboardData?.total_players ?? 0;
  const completedMatches = dashboardData?.completed_matches ?? 0;
  const scheduledMatches = dashboardData?.scheduled_matches ?? 0;

  const totalLeagueWeeks = Number(
    selectedLeagueRecord?.number_of_weeks ??
      readSetupValue(setup, 'number_of_weeks'),
  );

  const storedBlocks = Number(
    selectedLeagueRecord?.number_of_blocks ??
      readSetupValue(setup, 'number_of_blocks'),
  );

  const configuredBlocks = storedBlocks > 0 ? storedBlocks : totalBlocks;

  const weeksPerBlock =
    totalLeagueWeeks > 0 && configuredBlocks > 0
      ? Math.ceil(totalLeagueWeeks / configuredBlocks)
      : 0;

  const seasonName =
    selectedLeagueRecord?.season_name || readSetupValue(setup, 'season_name');

  const leagueFormat =
    selectedLeagueRecord?.league_format ||
    readSetupValue(setup, 'league_format');

  const leagueDay = readSetupValue(setup, 'league_day');
  const leagueDayTranslationKey = getLeagueDayTranslationKey(leagueDay);

  const gamesPerWeek =
    selectedLeagueRecord?.games_per_week ??
    readSetupValue(setup, 'games_per_week');

  useEffect(() => {
    let isCurrent = true;

    const fetchData = async () => {
      setIsLoadingSkeleton(true);
      setDashboardData(null);
      setLoadingBlockCount(0);
      setDashboardLoadError(null);

      try {
        if (
          selectedLeague === null ||
          selectedLeague === undefined ||
          selectedLeague === ''
        ) {
          setDashboardData(null);
          setDashboardLoadError(null);
          setIsLoadingSkeleton(false);
          setLoadingBlockCount(0);
          return;
        }

        const data = await getDashboardDataByLeagueId(selectedLeague);

        if (!isCurrent) return;

        setLoadingBlockCount(data?.total_blocks ?? 0);
        setDashboardData(data);

        if (!data) {
          setDashboardLoadError(t('DASHBOARD.ERRORS.UNABLE_TO_LOAD'));
        }
      } catch (err) {
        if (!isCurrent) return;

        console.error('Failed to load dashboard:', err);

        setDashboardData(null);
        setDashboardLoadError(t('DASHBOARD.ERRORS.UNABLE_TO_LOAD'));
      } finally {
        if (isCurrent) setIsLoadingSkeleton(false);
      }
    };

    void fetchData();

    return () => {
      isCurrent = false;
    };
  }, [
    selectedLeague,
    dashboardReloadKey,
    setDashboardData,
    setDashboardLoadError,
    setIsLoadingSkeleton,
    setLoadingBlockCount,
    t,
  ]);

  const formatValue = (value: string | number | undefined) => {
    if (value === undefined || value === null || value === '') {
      return t('COMMON.NOT_SET');
    }

    return String(value).replaceAll('_', ' ');
  };

  const leagueDescription = t('DASHBOARD.DESCRIPTION').replace(
    '{{league}}',
    selectedLeagueName || t('DASHBOARD.YOUR_LEAGUE'),
  );

  const averagePlayersDescription = t(
    'DASHBOARD.SUMMARY.AVERAGE_PLAYERS',
  ).replace('{{average}}', formatAverage(totalPlayers / totalTeams));

  const completedMatchesDescription = t('DASHBOARD.SUMMARY.COMPLETED_MATCHES')
    .replace('{{completed}}', String(completedMatches))
    .replace('{{scheduled}}', String(scheduledMatches));

  const upcomingMatchesCount = dashboardData?.upcoming_matches.length ?? 0;

  const upcomingMatchesDescription = t(
    'DASHBOARD.UPCOMING_MATCHES.COUNT',
  ).replace('{{count}}', String(upcomingMatchesCount));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <SharedHeader
            title={t('DASHBOARD.TITLE')}
            description={leagueDescription}
          />
        </div>

        <Button
          variant="outline"
          onClick={retryDashboard}
          disabled={isLoadingSkeleton}
          className="shrink-0 gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
        >
          <RefreshCw
            className={`h-4 w-4 ${isLoadingSkeleton ? 'animate-spin' : ''}`}
          />
          {t('DASHBOARD.REFRESH')}
        </Button>
      </div>

      {dashboardLoadError && (
        <Card className="border-red-500/30 bg-red-950/20">
          <CardContent className="py-4">
            <p className="text-sm text-red-300" role="alert">
              {t('DASHBOARD.ERRORS.ERROR_PREFIX')} {dashboardLoadError}
            </p>

            <Button
              onClick={retryDashboard}
              disabled={isLoadingSkeleton}
              className="mt-3"
            >
              {t('COMMON.RETRY')}
            </Button>
          </CardContent>
        </Card>
      )}

      {!dashboardLoadError && (
        <>
          <section className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#171124] to-[#110e19] p-4 shadow-[0_16px_60px_rgba(35,15,65,0.16)] sm:p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                <Activity className="h-5 w-5" />
              </div>

              <div>
                <h2 className="font-semibold text-white">
                  {t('DASHBOARD.QUICK_ACTIONS.TITLE')}
                </h2>
                <p className="text-xs text-slate-400">
                  {t('DASHBOARD.QUICK_ACTIONS.DESCRIPTION')}
                </p>
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-2">
              <button
                type="button"
                onClick={() => setCurrentPage('teams')}
                className="group flex min-w-0 items-center gap-4 rounded-xl border border-fuchsia-400/50 bg-gradient-to-r from-fuchsia-900/70 via-purple-900/60 to-violet-800/50 p-4 text-left transition hover:border-fuchsia-300 hover:brightness-110 sm:p-5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-fuchsia-300/15 text-fuchsia-200">
                  <UsersRound className="h-6 w-6" />
                </span>

                <span className="min-w-0 flex-1 border-l border-white/15 pl-4">
                  <span className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">
                      {t('DASHBOARD.QUICK_ACTIONS.ADD_TEAMS')}
                    </span>
                  </span>

                  <span className="block text-xs text-slate-300">
                    {t('DASHBOARD.QUICK_ACTIONS.ADD_TEAMS_DESCRIPTION')}
                  </span>
                </span>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-600 text-white transition group-hover:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage('timetable')}
                className="group flex min-w-0 items-center gap-4 rounded-xl border border-cyan-400/40 bg-gradient-to-r from-cyan-950/80 via-slate-900 to-violet-900/60 p-4 text-left transition hover:border-cyan-300 hover:brightness-110 sm:p-5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-300/15 text-cyan-100">
                  <CalendarPlus className="h-6 w-6" />
                </span>

                <span className="min-w-0 flex-1 border-l border-white/15 pl-4">
                  <span className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-white">
                      {t('DASHBOARD.QUICK_ACTIONS.GENERATE_SCHEDULE')}
                    </span>

                    <span className="rounded-full bg-cyan-200/15 px-2 py-0.5 text-[10px] font-medium text-cyan-100">
                      {t('DASHBOARD.QUICK_ACTIONS.OPEN_TIMETABLE')}
                    </span>
                  </span>

                  <span className="block text-xs text-slate-300">
                    {t('DASHBOARD.QUICK_ACTIONS.GENERATE_SCHEDULE_DESCRIPTION')}
                  </span>
                </span>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <DashboardSummaryCard
              label={t('DASHBOARD.SUMMARY.TOTAL_TEAMS')}
              value={totalTeams}
              isLoading={isLoadingSkeleton}
              description={
                totalTeams > 0
                  ? t('DASHBOARD.SUMMARY.REGISTERED_TEAMS')
                  : t('DASHBOARD.SUMMARY.NO_TEAMS')
              }
              icon={<UsersRound className="h-5 w-5" />}
            />

            <DashboardSummaryCard
              label={t('DASHBOARD.SUMMARY.TOTAL_PLAYERS')}
              value={totalPlayers}
              isLoading={isLoadingSkeleton}
              description={
                totalPlayers > 0 && totalTeams > 0
                  ? averagePlayersDescription
                  : t('DASHBOARD.SUMMARY.NO_PLAYERS')
              }
              icon={<CircleUserRound className="h-5 w-5" />}
            />

            <DashboardSummaryCard
              label={t('DASHBOARD.SUMMARY.MATCH_COMPLETION')}
              value={dashboardData?.completion_percentage ?? 0}
              suffix="%"
              isLoading={isLoadingSkeleton}
              description={completedMatchesDescription}
              icon={<Target className="h-5 w-5" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
            <DashboardBlockProgress
              totalBlocks={totalBlocks}
              dashboardData={dashboardData}
              matchesPerWeek={matchesPerWeek}
              weeksPerBlock={weeksPerBlock}
              isLoading={isLoadingSkeleton}
              loadingBlockCount={loadingBlockCount}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,0.8fr)]">
            <Card className="border-violet-300/10 bg-[#15121c]">
              <CardContent className="p-4 sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <CalendarDays className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      {t('DASHBOARD.UPCOMING_MATCHES.TITLE')}
                    </h2>

                    <p className="text-xs text-slate-400">
                      {upcomingMatchesDescription}
                      {upcomingMatchesCount > 4
                        ? ` · ${t('DASHBOARD.UPCOMING_MATCHES.SCROLL_HINT')}`
                        : ''}
                    </p>
                  </div>
                </div>

                {isLoadingSkeleton ? (
                  <div className="max-h-[460px] space-y-2 overflow-y-auto overscroll-contain pr-1">
                    {[0, 1, 2].map((item) => (
                      <div
                        key={item}
                        className="h-14 animate-pulse rounded-xl bg-white/[0.04]"
                      />
                    ))}
                  </div>
                ) : dashboardData?.upcoming_matches.length ? (
                  <div
                    className="max-h-[460px] space-y-2 overflow-y-auto overscroll-contain pr-1"
                    aria-label={t('DASHBOARD.UPCOMING_MATCHES.ARIA_LABEL')}
                    tabIndex={0}
                  >
                    {dashboardData.upcoming_matches.map((match) => (
                      <div
                        key={match.match_id}
                        className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-violet-300/10 bg-white/[0.02] p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]"
                      >
                        <span className="truncate text-sm font-medium text-white">
                          {match.team1_name}
                        </span>

                        <span className="rounded-md bg-violet-500/15 px-2 py-1 text-[10px] font-bold text-violet-200">
                          VS
                        </span>

                        <span className="truncate text-right text-sm font-medium text-white sm:text-left">
                          {match.team2_name}
                        </span>

                        <span className="col-span-3 flex items-center justify-between gap-2 border-t border-white/5 pt-2 text-[11px] text-slate-400 sm:col-span-1 sm:border-0 sm:pt-0">
                          <span>
                            {t('DASHBOARD.UPCOMING_MATCHES.BLOCK')}{' '}
                            {match.block_number} ·{' '}
                            {t('DASHBOARD.UPCOMING_MATCHES.WEEK')}{' '}
                            {match.week_number}
                          </span>

                          <span>
                            {t('DASHBOARD.UPCOMING_MATCHES.LANE')} {match.lane}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-violet-300/15 bg-white/[0.015] px-5 text-center">
                    <CalendarDays className="mb-2 h-6 w-6 text-violet-300/70" />

                    <p className="text-sm font-medium text-slate-200">
                      {t('DASHBOARD.UPCOMING_MATCHES.EMPTY_TITLE')}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {t('DASHBOARD.UPCOMING_MATCHES.EMPTY_DESCRIPTION')}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-violet-300/10 bg-[#15121c]">
              <CardContent className="p-4 sm:p-5">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
                    <Layers3 className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-semibold text-white">
                      {t('DASHBOARD.SNAPSHOT.TITLE')}
                    </h2>

                    <p className="text-xs text-slate-400">
                      {t('DASHBOARD.SNAPSHOT.DESCRIPTION')}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.SEASON')}
                    value={formatValue(seasonName)}
                  />

                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.FORMAT')}
                    value={formatValue(leagueFormat)}
                  />

                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.LEAGUE_DAY')}
                    value={
                      leagueDayTranslationKey
                        ? t(leagueDayTranslationKey)
                        : formatValue(leagueDay)
                    }
                  />

                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.GAMES_PER_WEEK')}
                    value={formatValue(gamesPerWeek)}
                  />

                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.LEAGUE_BLOCKS')}
                    value={formatValue(totalBlocks || configuredBlocks)}
                  />

                  <SnapshotRow
                    label={t('DASHBOARD.SNAPSHOT.MATCH_RESULTS')}
                    value={t('DASHBOARD.SNAPSHOT.COMPLETED').replace(
                      '{{count}}',
                      String(completedMatches),
                    )}
                    icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function SnapshotRow({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0">
      <span className="text-xs text-slate-400">{label}</span>

      <span className="flex items-center gap-2 text-right text-xs font-medium capitalize text-slate-100">
        {icon}
        {value}
      </span>
    </div>
  );
}
