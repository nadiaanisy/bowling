import {
  useEffect,
  useMemo
} from 'react';
import { SharedHeader } from '../SharedHeader';
import { useStatisticsSection } from '../../utils/hooks';
import {
  getAllMatchesGroupedByMatchAndBlock,
  getBlocksByLeague,
  getTeamsByLeague,
} from '../../utils/api/get';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import { Button } from '../../components/button';
import { buildLeagueStatistics } from '../../functions/statistics';
import { formatPoints } from '../../functions/formatPoints';
import { formatAverage } from '../../functions/formatAverage';
import {
  STATISTICS_CARD_CLASS,
  STATISTICS_COLORS,
  STATISTICS_INPUT_CLASS,
} from '../../utils/constants/statistics';
import {
  Activity,
  ClipboardCheck,
  Layers2,
  Medal,
  MonitorCheck,
  RefreshCw,
  Star,
  Target,
  Trophy,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

export default function Statistics() {
  const {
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
  } = useStatisticsSection();

  const league = listOfLeaguesByUser.find(
    (item) => String(item.id) === String(selectedLeague),
  );
  const setup = useMemo(
    () => (league?.setup_config ?? {}) as Record<string, unknown>,
    [league],
  );
  const gamesPerWeek = Math.max(
    1,
    Number(league?.games_per_week ?? setup.games_per_week ?? 3) || 3,
  );
  const playersPerGame = Math.max(
    1,
    Number(league?.players_per_game ?? setup.players_per_game ?? 1) || 1,
  );

  useEffect(() => {
    let current = true;
    const load = async () => {
      if (!selectedLeague) {
        setStatistics(null);
        setError('');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const [matchesByBlock, teams, blocks] = await Promise.all([
          getAllMatchesGroupedByMatchAndBlock(selectedLeague),
          getTeamsByLeague(selectedLeague),
          getBlocksByLeague(selectedLeague),
        ]);
        if (!current) return;
        setStatistics(
          buildLeagueStatistics(
            matchesByBlock,
            teams,
            blocks,
            setup,
            gamesPerWeek,
            playersPerGame,
          ),
        );
      } catch (loadError) {
        if (current) {
          setStatistics(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load league statistics.',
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
  }, [
    selectedLeague,
    reloadKey,
    gamesPerWeek,
    playersPerGame,
    setup,
    setError,
    setLoading,
    setStatistics,
  ]);

  const blockOptions = useMemo(
    () =>
      Array.from(
        new Set(
          statistics?.matches.map((match) => String(match.block_id)) ?? [],
        ),
      )
        .map((id) => ({
          id,
          number:
            statistics?.weekly.find((week) => week.blockId === id)
              ?.blockNumber ?? Number(id),
        }))
        .sort((left, right) => left.number - right.number),
    [statistics],
  );

  const filteredMatches = useMemo(
    () =>
      (statistics?.matches ?? []).filter((match) => {
        const hasRealTeam =
          match.team1.name.trim().toLowerCase() !== 'blind' ||
          match.team2.name.trim().toLowerCase() !== 'blind';
        return (
          hasRealTeam &&
          (blockFilter === 'all' || String(match.block_id) === blockFilter)
        );
      }),
    [statistics, blockFilter],
  );
  const standingsForBlock = useMemo(
    () =>
      blockFilter === 'all'
        ? (statistics?.standings ?? [])
        : (statistics?.pointsByBlock.find(
          (block) => block.blockId === blockFilter,
        )?.teams ?? []),
    [statistics, blockFilter],
  );
  const filteredStandings = useMemo(
    () =>
      standingsForBlock.filter(
        (team) => teamFilter === 'all' || team.id === teamFilter,
      ),
    [standingsForBlock, teamFilter],
  );
  const ascendingTeamOptions = useMemo(
    () =>
      [...(statistics?.standings ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    [statistics],
  );
  const filteredWeekly = useMemo(
    () =>
      (statistics?.weekly ?? []).filter(
        (week) => blockFilter === 'all' || week.blockId === blockFilter,
      ),
    [statistics, blockFilter],
  );
  const completedMatches = filteredMatches.filter(
    (match) => match.status === 'completed',
  ).length;
  const leader =
    (standingsForBlock[0]?.points ?? 0) > 0 ? standingsForBlock[0] : undefined;
  const blockPoints = useMemo(() => {
    if (!statistics) return [];
    if (blockFilter !== 'all')
      return (
        statistics.pointsByBlock
          .find((block) => block.blockId === blockFilter)
          ?.teams.filter((team) => team.points > 0)
          .slice(0, 6) ?? []
      );
    const totals = new Map<
      string,
      { id: string; name: string; points: number }
    >();
    statistics.pointsByBlock.forEach((block) =>
      block.teams.forEach((team) => {
        const current = totals.get(team.id) ?? {
          id: team.id,
          name: team.name,
          points: 0,
        };
        current.points += team.points;
        totals.set(team.id, current);
      }),
    );
    return Array.from(totals.values())
      .filter((team) => team.points > 0)
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
      .slice(0, 6);
  }, [statistics, blockFilter]);
  const maxBlockPoints = Math.max(1, ...blockPoints.map((team) => team.points));
  const completedFixtures = filteredMatches.filter(
    (match) => match.status === 'completed',
  );
  const savedTeamFixtures = filteredMatches.filter(
    (match) =>
      match.status === 'completed' ||
      (match.scoreState?.savedSides?.length ?? 0) > 0,
  );
  const awardWeeks = useMemo(() => {
    const unique = new Map<string, { key: string; label: string }>();
    filteredWeekly.forEach((week) => {
      const key = `${week.blockId}:${week.week}`;
      unique.set(key, {
        key,
        label: `Block ${week.blockNumber} · Week ${week.week}`,
      });
    });
    return Array.from(unique.values()).sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { numeric: true }),
    );
  }, [filteredWeekly]);
  const awardFixtures = useMemo(
    () =>
      savedTeamFixtures.filter(
        (match) =>
          awardWeekFilter === 'all' ||
          `${match.block_id}:${match.week_number}` === awardWeekFilter,
      ),
    [savedTeamFixtures, awardWeekFilter],
  );
  const overallPins = completedFixtures.reduce((sum, match) => {
    const sumTeam = (team: typeof match.team1) =>
      team.name.trim().toLowerCase() === 'blind'
        ? 0
        : team.players.reduce(
          (teamTotal, player) =>
            teamTotal +
              (Number(player.scratch) || 0) +
              (Number(player.hdc) || 0) * gamesPerWeek,
          0,
        );
    return sum + sumTeam(match.team1) + sumTeam(match.team2);
  }, 0);
  const completedTeamPerformances = completedFixtures.reduce(
    (sum, match) =>
      sum +
      Number(match.team1.name.trim().toLowerCase() !== 'blind') +
      Number(match.team2.name.trim().toLowerCase() !== 'blind'),
    0,
  );
  const teamHighs = useMemo(() => {
    const highs = new Map<string, { game: number; series: number }>();
    savedTeamFixtures.forEach((match) =>
      [match.team1, match.team2].forEach((team, teamIndex) => {
        const side = teamIndex === 0 ? 'team1' : 'team2';
        if (
          match.status !== 'completed' &&
          !match.scoreState?.savedSides?.includes(side)
        )
          return;
        if (team.name.trim().toLowerCase() === 'blind') return;
        const games = Array.from({ length: gamesPerWeek }, (_, gameIndex) =>
          team.players.reduce(
            (sum, player) =>
              sum +
              (Number(player[`g${gameIndex + 1}`]) || 0) +
              (Number(player.hdc) || 0),
            0,
          ),
        );
        const current = highs.get(String(team.id)) ?? { game: 0, series: 0 };
        current.game = Math.max(current.game, ...games);
        current.series = Math.max(
          current.series,
          games.reduce((sum, value) => sum + value, 0),
        );
        highs.set(String(team.id), current);
      }),
    );
    return highs;
  }, [savedTeamFixtures, gamesPerWeek]);
  const awards = useMemo(() => {
    const teamGames: Array<{ name: string; value: number; detail: string }> =
      [];
    const teamSeries: Array<{ name: string; value: number; detail: string }> =
      [];
    const playerGames: Array<{
      name: string;
      value: number;
      detail: string;
      gameOrder: number;
    }> = [];
    const playerSeries: Array<{ name: string; value: number; detail: string }> =
      [];
    awardFixtures.forEach((match) =>
      [match.team1, match.team2].forEach((team, teamIndex) => {
        const side = teamIndex === 0 ? 'team1' : 'team2';
        if (
          match.status !== 'completed' &&
          !match.scoreState?.savedSides?.includes(side)
        )
          return;
        if (team.name.trim().toLowerCase() === 'blind' || !team.players.length)
          return;
        const totals = Array.from({ length: gamesPerWeek }, (_, gameIndex) =>
          team.players.reduce(
            (sum, player) =>
              sum +
              (Number(player[`g${gameIndex + 1}`]) || 0) +
              (Number(player.hdc) || 0),
            0,
          ),
        );
        const series = totals.reduce((sum, value) => sum + value, 0);
        teamGames.push({
          name: team.name,
          value: Math.max(...totals),
          detail: `Game ${totals.indexOf(Math.max(...totals)) + 1} · Block ${match.block_id}, Week ${match.week_number}`,
        });
        teamSeries.push({
          name: team.name,
          value: series,
          detail: `Block ${match.block_id}, Week ${match.week_number}`,
        });
        team.players.forEach((player) => {
          const scores = Array.from(
            { length: gamesPerWeek },
            (_, gameIndex) =>
              (Number(player[`g${gameIndex + 1}`]) || 0) +
              (Number(player.hdc) || 0),
          );
          const high = Math.max(...scores);
          playerGames.push({
            name: player.name,
            value: high,
            detail: `${team.name} · Game ${scores.indexOf(high) + 1}`,
            gameOrder: scores.indexOf(high) + 1,
          });
          playerSeries.push({
            name: player.name,
            value: scores.reduce((sum, value) => sum + value, 0),
            detail: team.name,
          });
        });
      }),
    );
    const rank = (
      items: Array<{
        name: string;
        value: number;
        detail: string;
        gameOrder?: number;
      }>,
      limit: number,
    ) =>
      items
        .sort(
          (a, b) =>
            b.value - a.value ||
            (a.gameOrder ?? 0) - (b.gameOrder ?? 0) ||
            a.name.localeCompare(b.name),
        )
        .slice(0, limit);
    return {
      teamGames: rank(teamGames, 5),
      teamSeries: rank(teamSeries, 5),
      playerGames: rank(playerGames, 10),
      playerSeries: rank(playerSeries, 10),
    };
  }, [awardFixtures, gamesPerWeek]);

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <SharedHeader
            title="Statistics"
            description={`League results and standings · ${selectedLeagueName || 'Current League'}`}
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading || !selectedLeague}
          className="gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />{' '}
          Refresh
        </Button>
      </div>

      {error && (
        <Card className="border-red-500/30 bg-red-950/20">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
            <p role="alert" className="text-sm text-red-300">
              Statistics error: {error}
            </p>
            <Button
              variant="outline"
              onClick={() => setReloadKey((key) => key + 1)}
              disabled={loading}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className={STATISTICS_CARD_CLASS}>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <label className="min-w-[180px] flex-1 space-y-1.5 text-xs font-medium text-slate-400">
            Block
            <select
              className={STATISTICS_INPUT_CLASS}
              value={blockFilter}
              onChange={(event) => setBlockFilter(event.target.value)}
            >
              <option value="all">All blocks</option>
              {blockOptions.map((block) => (
                <option key={block.id} value={block.id}>
                  Block {block.number}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[180px] flex-1 space-y-1.5 text-xs font-medium text-slate-400">
            Team standings
            <select
              className={STATISTICS_INPUT_CLASS}
              value={teamFilter}
              onChange={(event) => setTeamFilter(event.target.value)}
            >
              <option value="all">All teams</option>
              {ascendingTeamOptions.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
          <p className="pb-2 text-xs text-slate-500">
            Points use this league&apos;s saved setup rules.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Activity}
          label="League matches"
          value={filteredMatches.length}
          detail="Scheduled matches in selected block"
          loading={loading}
        />
        <StatCard
          icon={Trophy}
          label="Completed"
          value={completedMatches}
          detail={
            filteredMatches.length
              ? `${Math.round((completedMatches / filteredMatches.length) * 100)}% of selected schedule`
              : 'No matches scheduled'
          }
          loading={loading}
          tone="green"
        />
        <StatCard
          icon={UsersRound}
          label="Registered teams"
          value={statistics?.standings.length ?? 0}
          detail="Blind fixtures are excluded from schedule totals"
          loading={loading}
          tone="cyan"
        />
        <StatCard
          icon={Target}
          label="Total pins recorded"
          value={overallPins.toLocaleString()}
          detail="Registered teams · scratch pins plus handicap"
          loading={loading}
          tone="purple"
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
        <Card className={STATISTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Medal className="h-5 w-5 text-violet-300" /> League standings
            </CardTitle>
            <CardDescription>
              Ranked by league points, then wins and total pins.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[410px] overflow-x-auto overflow-y-auto overscroll-contain">
            <table className="w-full min-w-[670px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-3 py-3">Pos.</th>
                  <th className="px-3 py-3">Team</th>
                  <th className="px-3 py-3 text-right">Games</th>
                  <th className="px-3 py-3 text-right">Points</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3 text-right">High GH</th>
                  <th className="px-3 py-3 text-right">High SH</th>
                </tr>
              </thead>
              <tbody>
                {filteredStandings.map((team, index) => (
                  <tr
                    key={team.id}
                    className="border-b border-white/[0.06] last:border-0"
                  >
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-bold ${index === 0 ? 'bg-violet-500/25 text-violet-200' : 'bg-white/[0.05] text-slate-300'}`}
                      >
                        {index + 1}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-medium text-white">
                      {team.name}
                    </td>
                    <td className="px-3 py-3 text-right text-slate-300">
                      {team.games}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-violet-200">
                      {formatPoints(team.points)}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                      {team.pins.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                      {(
                        teamHighs.get(String(team.id))?.game ?? 0
                      ).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                      {(
                        teamHighs.get(String(team.id))?.series ?? 0
                      ).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {!loading && filteredStandings.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-3 py-10 text-center text-slate-400"
                    >
                      No team results to show yet.
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-3 py-10 text-center text-slate-400"
                    >
                      Loading league statistics…
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className={STATISTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-violet-300" />
              {blockFilter === 'all'
                ? 'Top teams'
                : `Top teams · Block ${blockOptions.find((block) => block.id === blockFilter)?.number ?? ''}`}
            </CardTitle>
            <CardDescription>
              League points earned from completed matches.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {blockPoints.length ? (
              blockPoints.map((team, index) => (
                <div key={team.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-slate-200">{team.name}</span>
                    <span className="font-semibold tabular-nums text-violet-200">
                      {formatPoints(team.points)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(team.points / maxBlockPoints) * 100}%`,
                        backgroundColor:
                          STATISTICS_COLORS[index % STATISTICS_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">
                Points appear after match scores are completed.
              </p>
            )}
            {leader && (
              <div className="mt-3 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                  Current leader
                </p>
                <p className="mt-1 truncate text-lg font-bold text-white">
                  {leader.name}
                </p>
                <p className="text-sm text-slate-300">
                  {formatPoints(leader.points)} league points · {leader.wins}{' '}
                  wins
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
        <Card className={STATISTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-violet-300" /> Weekly
              results
            </CardTitle>
            <CardDescription>
              Scheduled and completed fixtures for each league week.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[310px] overflow-x-auto overflow-y-auto overscroll-contain">
            <table className="w-full min-w-[530px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-3 py-3">Week</th>
                  <th className="px-3 py-3 text-right">Matches</th>
                  <th className="px-3 py-3 text-right">Completed</th>
                  <th className="px-3 py-3 text-right">Completion</th>
                  <th className="px-3 py-3 text-right">Avg team score</th>
                </tr>
              </thead>
              <tbody>
                {filteredWeekly.map((week) => {
                  const weekMatches =
                    statistics?.matches.filter(
                      (match) =>
                        String(match.block_id) === week.blockId &&
                        Number(match.week_number) === week.week &&
                        (match.team1.name.toLowerCase() !== 'blind' ||
                          match.team2.name.toLowerCase() !== 'blind'),
                    ) ?? [];
                  const completedWeekMatches = weekMatches.filter(
                    (match) => match.status === 'completed',
                  );
                  const done = completedWeekMatches.length;
                  const pins = completedWeekMatches.reduce(
                    (sum, match) =>
                      sum +
                      (match.team1.name.toLowerCase() === 'blind'
                        ? 0
                        : match.team1.players.reduce(
                          (teamSum, player) =>
                            teamSum +
                              (Number(player.scratch) || 0) +
                              (Number(player.hdc) || 0) * gamesPerWeek,
                          0,
                        )) +
                      (match.team2.name.toLowerCase() === 'blind'
                        ? 0
                        : match.team2.players.reduce(
                          (teamSum, player) =>
                            teamSum +
                              (Number(player.scratch) || 0) +
                              (Number(player.hdc) || 0) * gamesPerWeek,
                          0,
                        )),
                    0,
                  );
                  const performances = completedWeekMatches.reduce(
                    (sum, match) =>
                      sum +
                      Number(match.team1.name.toLowerCase() !== 'blind') +
                      Number(match.team2.name.toLowerCase() !== 'blind'),
                    0,
                  );
                  return (
                    <tr
                      key={`${week.blockId}:${week.week}`}
                      className="border-b border-white/[0.06] last:border-0"
                    >
                      <td className="px-3 py-3 text-white">
                        Block {week.blockNumber} · Week {week.week}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-300">
                        {week.matches}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-300">
                        {done}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-300">
                        {week.matches
                          ? `${Math.round((done / week.matches) * 100)}%`
                          : '—'}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-300">
                        {performances
                          ? formatAverage(pins / performances)
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
                {!loading && !filteredWeekly.length && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-3 py-8 text-center text-slate-400"
                    >
                      No scheduled weeks found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
        <Card className={STATISTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MonitorCheck className="h-5 w-5 text-violet-300" /> League
              snapshot
            </CardTitle>
            <CardDescription>
              Quick highlights from saved results.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Snapshot
              label="Current top team"
              value={leader?.name ?? 'No results yet'}
              detail={
                leader
                  ? `${formatPoints(leader.points)} points`
                  : 'Complete a match to begin'
              }
            />
            <Snapshot
              label="Most matches scheduled"
              value={String(
                Math.max(0, ...standingsForBlock.map((team) => team.matches)),
              )}
              detail="For a registered team"
            />
            <Snapshot
              label="Average pins per team performance"
              value={
                completedTeamPerformances
                  ? formatAverage(overallPins / completedTeamPerformances)
                  : '—'
              }
              detail="Pins plus handicap, completed scores"
            />
          </CardContent>
        </Card>
      </div>

      <Card className={STATISTICS_CARD_CLASS}>
        <CardContent className="flex items-start gap-3 p-4">
          <Layers2 className="h-5 w-5 text-violet-300" />
          <div className="space-y-2">
            <label
              htmlFor="award-week-filter"
              className="block text-sm font-medium text-slate-300"
            >
              High game/series week
            </label>
            <select
              id="award-week-filter"
              className={STATISTICS_INPUT_CLASS}
              style={{ width: 250 }}
              value={awardWeekFilter}
              onChange={(event) => setAwardWeekFilter(event.target.value)}
            >
              <option value="all">All weeks</option>
              {awardWeeks.map((week) => (
                <option key={week.key} value={week.key}>
                  {week.label}
                </option>
              ))}
            </select>
          </div>
        </CardContent>

        <div className="grid items-start gap-4 px-4 pb-4 xl:grid-cols-2">
          <AwardsCard
            title="Team High Game & Series"
            description="Top 5 team performances including handicap."
            leftTitle="High Game Handicap"
            leftItems={awards.teamGames}
            rightTitle="High Series Handicap"
            rightItems={awards.teamSeries}
            loading={loading}
          />
          <AwardsCard
            title="Single High Games and Series"
            description="Top 10 individual performances including handicap."
            leftTitle="High Game Handicap"
            leftItems={awards.playerGames}
            rightTitle="High Series Handicap"
            rightItems={awards.playerSeries}
            loading={loading}
            scrollAfter={5}
          />
        </div>
      </Card>
    </main>
  );
}

function AwardsCard({
  title,
  description,
  leftTitle,
  leftItems,
  rightTitle,
  rightItems,
  loading,
  scrollAfter,
}: {
  title: string;
  description: string;
  leftTitle: string;
  leftItems: Array<{ name: string; value: number; detail: string }>;
  rightTitle: string;
  rightItems: Array<{ name: string; value: number; detail: string }>;
  loading: boolean;
  scrollAfter?: number;
}) {
  const list = (
    heading: string,
    items: Array<{ name: string; value: number; detail: string }>,
  ) => (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-semibold text-violet-200">{heading}</h3>
      {loading ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : items.length ? (
        <ol
          className={`space-y-2 ${scrollAfter && items.length > scrollAfter ? 'max-h-[300px] overflow-y-auto overscroll-contain pr-1' : ''}`}
        >
          {items.map((item, index) => (
            <li
              key={`${item.name}-${item.value}-${index}`}
              className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-violet-500/15 text-xs font-bold text-violet-200">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">
                  {item.name}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {item.detail}
                </span>
              </span>
              <span className="font-semibold tabular-nums text-emerald-200">
                {item.value}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-4 text-sm text-slate-400">No completed scores yet.</p>
      )}
    </div>
  );
  return (
    <Card className={STATISTICS_CARD_CLASS}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-2">
        {list(leftTitle, leftItems)}
        {list(rightTitle, rightItems)}
      </CardContent>
    </Card>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  loading,
  tone = 'violet',
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  detail: string;
  loading: boolean;
  tone?: 'violet' | 'green' | 'cyan' | 'purple';
}) {
  const toneClass = {
    violet: 'bg-violet-500/15 text-violet-200',
    green: 'bg-emerald-500/15 text-emerald-300',
    cyan: 'bg-cyan-500/15 text-cyan-200',
    purple: 'bg-fuchsia-500/15 text-fuchsia-200',
  }[tone];
  return (
    <Card className={`${STATISTICS_CARD_CLASS} min-w-0`}>
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${toneClass}`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-slate-300">{label}</p>
          <p className="text-2xl font-bold text-white">
            {loading ? '—' : value}
          </p>
          <p className="truncate text-xs text-slate-500">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Snapshot({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-violet-300/10 bg-white/[0.02] p-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 truncate font-semibold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{detail}</p>
    </div>
  );
}
