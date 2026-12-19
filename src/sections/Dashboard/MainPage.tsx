import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { SharedHeader } from '../SharedHeader';
import {
  DashboardBlockProgress,
  DashboardSummaryCard
} from './DashboardCards';
import { UseHook } from '../../utils/hooks';
import { getDashboardDataByLeagueId } from '../../utils/api/get';
import {
  Card,
  CardContent
} from '../../components/card';
import { Button } from '../../components/button';
import { formatAverage } from '../../functions/formatAverage';
import { DEFAULT_MATCHES_PER_WEEK } from '../../utils/constants/defaultMatchPerWeek';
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

const readSetupValue = (
  setup: Record<string, unknown>,
  key: string,
): string => {
  const value = setup[key];
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : '';
};

export default function Dashboard() {
  const {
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

        if (!data) setDashboardLoadError('Unable to load dashboard data.');
      } catch (err) {
        if (!isCurrent) return;

        setDashboardData(null);
        setDashboardLoadError(
          err instanceof Error ? err.message : 'Unable to load dashboard data.',
        );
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
  ]);

  const formatValue = (value: string | number | undefined) => {
    if (value === undefined || value === null || value === '') return 'Not set';
    return String(value).replaceAll('_', ' ');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <SharedHeader
            title="Dashboard"
            description={`Overview of ${selectedLeagueName || 'your bowling league'}`}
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
          Refresh
        </Button>
      </div>

      {dashboardLoadError && (
        <Card className="border-red-500/30 bg-red-950/20">
          <CardContent className="py-4">
            <p className="text-sm text-red-300" role="alert">
              Dashboard error: {dashboardLoadError}
            </p>
            <Button
              onClick={retryDashboard}
              disabled={isLoadingSkeleton}
              className="mt-3"
            >
              Retry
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
                <h2 className="font-semibold text-white">Quick Actions</h2>
                <p className="text-xs text-slate-400">
                  League tools to help you get started.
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
                    <span className="font-semibold text-white">Add Teams</span>
                  </span>
                  <span className="block text-xs text-slate-300">
                    Set up teams and build your roster.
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
                      Generate Schedule
                    </span>
                    <span className="rounded-full bg-cyan-200/15 px-2 py-0.5 text-[10px] font-medium text-cyan-100">
                      Open timetable
                    </span>
                  </span>
                  <span className="block text-xs text-slate-300">
                    Create weekly matchups for your league.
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
              label="Total Teams"
              value={totalTeams}
              isLoading={isLoadingSkeleton}
              description={
                totalTeams > 0
                  ? 'Registered league teams'
                  : 'Teams will appear here once added.'
              }
              icon={<UsersRound className="h-5 w-5" />}
            />
            <DashboardSummaryCard
              label="Total Players"
              value={totalPlayers}
              isLoading={isLoadingSkeleton}
              description={
                totalPlayers > 0 && totalTeams > 0
                  ? `Average ${formatAverage(totalPlayers / totalTeams)} players per team`
                  : 'Players will appear here once registered.'
              }
              icon={<CircleUserRound className="h-5 w-5" />}
            />
            <DashboardSummaryCard
              label="Match Completion"
              value={dashboardData?.completion_percentage ?? 0}
              suffix="%"
              isLoading={isLoadingSkeleton}
              description={`${completedMatches} of ${scheduledMatches} scheduled matches`}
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
                      Upcoming Matches
                    </h2>
                    <p className="text-xs text-slate-400">
                      {dashboardData?.upcoming_matches.length ?? 0} upcoming
                      matchups
                      {(dashboardData?.upcoming_matches.length ?? 0) > 4
                        ? ' · scroll to see all'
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
                    aria-label="Upcoming scheduled matches"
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
                            Block {match.block_number} · Week{' '}
                            {match.week_number}
                          </span>
                          <span>Lane {match.lane}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-violet-300/15 bg-white/[0.015] px-5 text-center">
                    <CalendarDays className="mb-2 h-6 w-6 text-violet-300/70" />
                    <p className="text-sm font-medium text-slate-200">
                      No upcoming matches yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Matches will appear here after the schedule is generated.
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
                      League Snapshot
                    </h2>
                    <p className="text-xs text-slate-400">Key setup details</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <SnapshotRow label="Season" value={formatValue(seasonName)} />
                  <SnapshotRow
                    label="Format"
                    value={formatValue(leagueFormat)}
                  />
                  <SnapshotRow
                    label="League Day"
                    value={formatValue(leagueDay)}
                  />
                  <SnapshotRow
                    label="Games per Week"
                    value={formatValue(gamesPerWeek)}
                  />
                  <SnapshotRow
                    label="League Blocks"
                    value={formatValue(totalBlocks || configuredBlocks)}
                  />
                  <SnapshotRow
                    label="Match Results"
                    value={`${completedMatches} completed`}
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
