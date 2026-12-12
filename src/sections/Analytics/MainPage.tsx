import {
useEffect,
useMemo,
useState
} from 'react';
import type { ReactNode } from 'react';
import { SharedHeader } from '../SharedHeader';
import { AnalyticsScoreType } from '../../utils/type';
import { useAnalyticsSection } from '../../utils/hooks';
import {
  getAllMatchesGroupedByMatchAndBlock,
  getBlocksByLeague,
} from '../../utils/api/get';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import {
  AnalyticsSession,
  AnalyticsPlayerSession,
} from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  buildAnalyticsData,
  fmt,
  getAnalyticsGame,
  getAnalyticsScore,
} from '../../functions/analytics';
import { formatAverage } from '../../functions/formatAverage';
import {
  ANALYTICS_CARD_CLASS,
  ANALYTICS_COLORS,
  ANALYTICS_INPUT_CLASS,
} from '../../utils/constants/analytics';
import {
  Activity,
  Download,
  Printer,
  Search,
  RefreshCw,
  UsersRound,
  X,
} from 'lucide-react';

export default function Analytics() {
  const {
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
  } = useAnalyticsSection();

  const league = listOfLeaguesByUser.find(
    (item) => String(item.id) === String(selectedLeague),
  );
  const setup = (league?.setup_config ?? {}) as Record<string, unknown>;
  const gamesPerWeek = Math.max(
    1,
    Number(league?.games_per_week ?? setup.games_per_week ?? 3) || 3,
  );
  const playersPerGame = Math.max(
    1,
    Number(league?.players_per_game ?? setup.players_per_game ?? 4) || 4,
  );
  const blindScore = Math.max(0, Number(setup.blind_score ?? 120) || 120);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!selectedLeague) {
        setData(null);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const [matches, blocks] = await Promise.all([
          getAllMatchesGroupedByMatchAndBlock(selectedLeague),
          getBlocksByLeague(selectedLeague),
        ]);
        if (active)
          setData(
            buildAnalyticsData(
              matches,
              blocks,
              gamesPerWeek,
              playersPerGame,
              blindScore,
            ),
          );
      } catch (e) {
        if (active) {
          setData(null);
          setError(
            e instanceof Error ? e.message : 'Could not load analytics.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedLeague, gamesPerWeek, playersPerGame, blindScore, reload]);

  const sessions = useMemo(
    () =>
      (data?.sessions ?? []).filter(
        (s) => blockFilter === 'all' || s.blockId === blockFilter,
      ),
    [data, blockFilter],
  );
  const scopedSessions = useMemo(() => {
    let rows = sessions.filter(
      (s) =>
        (!dateFrom || !s.date || s.date >= dateFrom) &&
        (!dateTo || !s.date || s.date <= dateTo),
    );
    const fromIndex =
      fromSession === 'all'
        ? -1
        : sessions.findIndex((s) => s.key === fromSession);
    const toIndex =
      toSession === 'all'
        ? sessions.length
        : sessions.findIndex((s) => s.key === toSession);
    if (fromIndex >= 0 || (toIndex >= 0 && toIndex < sessions.length)) {
      const lo = Math.max(0, fromIndex);
      const hi = toIndex < 0 ? sessions.length : toIndex + 1;
      const allowed = new Set(sessions.slice(lo, hi).map((s) => s.key));
      rows = rows.filter((s) => allowed.has(s.key));
    }
    return rows;
  }, [sessions, fromSession, toSession, dateFrom, dateTo]);
  const sessionSet = useMemo(
    () => new Set(scopedSessions.map((s) => s.key)),
    [scopedSessions],
  );
  const filteredRows = useMemo(
    () =>
      (data?.playerSessions ?? []).filter(
        (row) =>
          sessionSet.has(row.sessionKey) &&
          (teamFilter === 'all' || row.teamName === teamFilter) &&
          (playerFilter === 'all' || row.playerId === playerFilter),
      ),
    [data, sessionSet, teamFilter, playerFilter],
  );
  const players = useMemo(() => {
    const map = new Map<string, { id: string; name: string; team: string }>();
    filteredRows.forEach((r) =>
      map.set(r.playerId, {
        id: r.playerId,
        name: r.playerName,
        team: r.teamName,
      }),
    );
    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [filteredRows]);
  const selectedPlayerRows = useMemo(
    () =>
      filteredRows
        .filter((r) => r.playerId === detailId)
        .sort((a, b) => a.blockNumber - b.blockNumber || a.week - b.week),
    [filteredRows, detailId],
  );
  const latestByPlayer = useMemo(() => {
    const map = new Map<string, AnalyticsPlayerSession>();
    filteredRows.forEach((row) => {
      const prev = map.get(row.playerId);
      if (
        !prev ||
        row.blockNumber > prev.blockNumber ||
        (row.blockNumber === prev.blockNumber && row.week >= prev.week)
      )
        map.set(row.playerId, row);
    });
    return Array.from(map.values());
  }, [filteredRows]);
  const ranking = useMemo(
    () =>
      latestByPlayer.map((row) => {
        const history = (data?.playerSessions ?? [])
          .filter(
            (x) =>
              x.playerId === row.playerId &&
              sessionSet.has(x.sessionKey) &&
              (teamFilter === 'all' || x.teamName === teamFilter),
          )
          .sort((a, b) => a.blockNumber - b.blockNumber || a.week - b.week);
        const games = history.flatMap((h) =>
          h.games.map((g) => getAnalyticsGame(g, h.handicap, scoreType)),
        );
        const mean = games.length
          ? games.reduce((s, n) => s + n, 0) / games.length
          : 0;
        const deviation = games.length
          ? Math.sqrt(
              games.reduce((s, n) => s + (n - mean) ** 2, 0) / games.length,
            )
          : Infinity;
        const lowGame = games.length ? Math.min(...games) : 0;
        const first = history[0];
        const highGameHandicap = Math.max(
          0,
          ...history.flatMap((h) => h.games.map((game) => game + h.handicap)),
        );
        const highSeriesHandicap = Math.max(0, ...history.map((h) => h.total));
        return {
          ...row,
          delta: first && history.length > 1 ? row.average - first.average : 0,
          deviation,
          lowGame,
          total: history.reduce((sum, h) => sum + h.total, 0),
          scratchTotal: history.reduce((sum, h) => sum + h.scratch, 0),
          points: history.reduce((sum, h) => sum + h.points, 0),
          highGame: highGameHandicap,
          highSeries: highSeriesHandicap,
          sample: history.reduce((s, h) => s + h.games.length, 0),
        };
      }),
    [latestByPlayer, data, sessionSet, scoreType, teamFilter],
  );
  const sortedRanking = useMemo(() => {
    const values: Record<
      string,
      (row: (typeof ranking)[number]) => number | string
    > = {
      playerName: (row) => row.playerName,
      teamName: (row) => row.teamName,
      sample: (row) => row.sample,
      points: (row) => row.points,
      total: (row) => row.total,
      scratchTotal: (row) => row.scratchTotal,
      average: (row) => row.average,
      handicap: (row) => row.handicap,
      highGame: (row) => row.highGame,
      highSeries: (row) => row.highSeries,
      deviation: (row) => row.deviation,
    };
    const getValue = values[historySort.key];
    if (!getValue) return ranking;
    return ranking.slice().sort((left, right) => {
      const a = getValue(left);
      const b = getValue(right);
      const comparison =
        typeof a === 'string' && typeof b === 'string'
          ? a.localeCompare(b)
          : Number(a) - Number(b);
      return historySort.direction === 'asc' ? comparison : -comparison;
    });
  }, [ranking, historySort]);
  const alerts = useMemo(() => {
    const result: Array<{
      row: AnalyticsPlayerSession;
      delta: number;
      kind: string;
    }> = [];
    const byPlayer = new Map<string, AnalyticsPlayerSession[]>();
    filteredRows.forEach((row) =>
      byPlayer.set(row.playerId, [...(byPlayer.get(row.playerId) ?? []), row]),
    );
    byPlayer.forEach((history) => {
      history.sort((a, b) => a.blockNumber - b.blockNumber || a.week - b.week);
      history.slice(1).forEach((row, i) => {
        const previous = history[i];
        const delta = row.average - previous.average;
        if (Math.abs(delta) >= alertThreshold)
          result.push({ row, delta, kind: 'average' });
        if (Math.abs(row.handicap - previous.handicap) >= alertThreshold)
          result.push({
            row,
            delta: row.handicap - previous.handicap,
            kind: 'handicap',
          });
      });
    });
    return result;
  }, [filteredRows, alertThreshold]);
  const compareRows = useMemo(
    () =>
      compareIds
        .map((id) => ({
          id,
          name: players.find((p) => p.id === id)?.name ?? 'Player',
          rows: filteredRows
            .filter(
              (r) =>
                r.playerId === id &&
                (trendTeamFilter === 'all' || r.teamName === trendTeamFilter),
            )
            .sort((a, b) => a.blockNumber - b.blockNumber || a.week - b.week),
        }))
        .filter((p) => p.rows.length),
    [compareIds, players, filteredRows, trendTeamFilter],
  );
  const resolvePeriod = (start: string, end: string, half: 'a' | 'b') => {
    if (!sessions.length) return [];
    if (
      sessions.length < 2 &&
      half === 'b' &&
      start === 'auto' &&
      end === 'auto'
    )
      return [];
    const split = Math.ceil(sessions.length / 2);
    const defaultStart = half === 'a' ? 0 : split;
    const defaultEnd =
      half === 'a' ? Math.max(0, split - 1) : sessions.length - 1;
    const startIndex =
      start === 'auto'
        ? defaultStart
        : sessions.findIndex((session) => session.key === start);
    const endIndex =
      end === 'auto'
        ? defaultEnd
        : sessions.findIndex((session) => session.key === end);
    if (startIndex < 0 || endIndex < 0) return [];
    return sessions.slice(
      Math.min(startIndex, endIndex),
      Math.max(startIndex, endIndex) + 1,
    );
  };
  const periodA = resolvePeriod(periodAFrom, periodATo, 'a');
  const periodB = resolvePeriod(periodBFrom, periodBTo, 'b');
  const summarizePeriod = (period: typeof sessions) => {
    const keys = new Set(period.map((session) => session.key));
    const grouped = new Map<string, AnalyticsPlayerSession[]>();
    (data?.playerSessions ?? [])
      .filter(
        (row) =>
          keys.has(row.sessionKey) &&
          (teamFilter === 'all' || row.teamName === teamFilter) &&
          (playerFilter === 'all' || row.playerId === playerFilter),
      )
      .forEach((row) =>
        grouped.set(row.playerId, [...(grouped.get(row.playerId) ?? []), row]),
      );
    return Array.from(grouped, ([id, history]) => {
      history.sort((a, b) => a.blockNumber - b.blockNumber || a.week - b.week);
      const latest = history[history.length - 1];
      const score = history.reduce(
        (sum, row) => sum + getAnalyticsScore(row, scoreType),
        0,
      );
      return {
        id,
        name: latest.playerName,
        team: latest.teamName,
        average: latest.average,
        handicap: latest.handicap,
        score,
        games: history.reduce((sum, row) => sum + row.games.length, 0),
      };
    });
  };
  const periodSummaryA = summarizePeriod(periodA);
  const periodSummaryB = summarizePeriod(periodB);
  const periodComparison = periodSummaryA
    .map((a) => {
      const b = periodSummaryB.find((item) => item.id === a.id);
      return b
        ? {
            ...a,
            averageB: b.average,
            scoreB: b.score,
            handicapB: b.handicap,
            gamesB: b.games,
          }
        : null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const exportCsv = () => {
    const header = [
      'Player',
      'Team',
      'Block',
      'Week',
      'Date',
      'Average',
      'Handicap',
      'Scratch',
      'Handicap pins',
      'Total',
      'Games recorded',
      'Missing games',
    ];
    const lines = filteredRows.map((r) =>
      [
        r.playerName,
        r.teamName,
        r.blockNumber,
        r.week,
        r.date ?? '',
        r.average.toFixed(2),
        r.handicap,
        r.scratch,
        r.handicapPins,
        r.total,
        r.games.length,
        r.missingGames,
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'league-player-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  };
  const toggleCompare = (id: string) =>
    setCompareIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.length < 5
          ? [...current, id]
          : current,
    );
  const compareChoices = players.filter(
    (player) =>
      !compareIds.includes(player.id) &&
      (trendTeamFilter === 'all' || player.team === trendTeamFilter) &&
      `${player.name} ${player.team}`
        .toLowerCase()
        .includes(compareSearch.toLowerCase()),
  );
  const leagueAverage = latestByPlayer.length
    ? latestByPlayer.reduce((s, r) => s + r.average, 0) / latestByPlayer.length
    : 0;
  const selectedIncompleteMatches = scopedSessions.reduce(
    (sum, session) => sum + session.incompleteMatches,
    0,
  );
  const selectedIncompleteGames = scopedSessions.reduce(
    (sum, session) => sum + session.incompleteGames,
    0,
  );
  const teamBreakdown = Array.from(
    new Set(filteredRows.map((row) => row.teamName)),
  )
    .map((team) => {
      const rows = filteredRows.filter((row) => row.teamName === team);
      const latest = new Map<string, AnalyticsPlayerSession>();
      rows.forEach((row) => {
        const old = latest.get(row.playerId);
        if (
          !old ||
          row.blockNumber > old.blockNumber ||
          (row.blockNumber === old.blockNumber && row.week >= old.week)
        )
          latest.set(row.playerId, row);
      });
      const roster = Array.from(latest.values());
      return {
        team,
        count: roster.length,
        average: roster.length
          ? roster.reduce((sum, row) => sum + row.average, 0) / roster.length
          : 0,
        scratch: rows.reduce((sum, row) => sum + row.scratch, 0),
        total: rows.reduce((sum, row) => sum + row.total, 0),
      };
    })
    .sort((a, b) => a.team.localeCompare(b.team));
  const scoreDistribution = [
    { label: '<100', min: 0, max: 99 },
    { label: '100–149', min: 100, max: 149 },
    { label: '150–179', min: 150, max: 179 },
    { label: '180–199', min: 180, max: 199 },
    { label: '200+', min: 200, max: Infinity },
  ].map((bucket) => ({
    ...bucket,
    count: filteredRows.reduce(
      (count, row) =>
        count +
        row.games.filter((game) => {
          const score = getAnalyticsGame(game, row.handicap, scoreType);
          return score >= bucket.min && score <= bucket.max;
        }).length,
      0,
    ),
  }));
  const teamChartRows = teamBreakdown
    .slice()
    .sort((a, b) => b.average - a.average)
    .slice(0, 10);
  const exportPlayerCsv = () => {
    if (!selectedPlayerRows.length) return;
    const header = [
      'Block',
      'Week',
      'Date',
      'Games',
      'Scratch',
      'Handicap',
      'Total',
      'Average',
      'League average',
      'Sample games',
      'Missing games',
    ];
    const lines = selectedPlayerRows.map((row) =>
      [
        row.blockNumber,
        row.week,
        row.date ?? '',
        row.games.join(' | '),
        row.scratch,
        row.handicap,
        row.total,
        row.average.toFixed(2),
        row.leagueAverage.toFixed(2),
        row.games.length,
        row.missingGames,
      ]
        .map((value) => `"${String(value).replaceAll('"', '""')}"`)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...lines].join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedPlayerRows[0].playerName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-analytics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <SharedHeader
        title="Analytics"
        description={`Player performance and trends${selectedLeagueName ? ` · ${selectedLeagueName}` : ''}`}
      />
      {error && (
        <Card className="border-red-500/30 bg-red-950/20">
          <CardContent className="p-4 text-sm text-red-200">
            {error}
          </CardContent>
        </Card>
      )}
      <Card className={ANALYTICS_CARD_CLASS}>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <Filter label="Block">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={blockFilter}
              onChange={(e) => {
                setBlockFilter(e.target.value);
                setFromSession('all');
                setToSession('all');
              }}
            >
              <option value="all">All blocks</option>
              {Array.from(
                new Map(
                  (data?.sessions ?? []).map((s) => [s.blockId, s.blockNumber]),
                ).entries(),
              )
                .sort((a, b) => a[1] - b[1])
                .map(([id, n]) => (
                  <option key={id} value={id}>
                    Block {n}
                  </option>
                ))}
            </select>
          </Filter>
          <Filter label="Team">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
            >
              <option value="all">All teams</option>
              {data?.teamNames.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Filter>
          <Filter label="Player">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={playerFilter}
              onChange={(e) => {
                setPlayerFilter(e.target.value);
                if (e.target.value !== 'all') setDetailId(e.target.value);
              }}
            >
              <option value="all">All players</option>
              {players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="From week">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={fromSession}
              onChange={(e) => setFromSession(e.target.value)}
            >
              <option value="all">Beginning</option>
              {sessions.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="To week">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={toSession}
              onChange={(e) => setToSession(e.target.value)}
            >
              <option value="all">Latest</option>
              {sessions.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="From date">
            <input
              type="date"
              className={ANALYTICS_INPUT_CLASS}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </Filter>
          <Filter label="To date">
            <input
              type="date"
              className={ANALYTICS_INPUT_CLASS}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </Filter>
          <Filter label="Score type">
            <select
              className={ANALYTICS_INPUT_CLASS}
              value={scoreType}
              onChange={(e) =>
                setScoreType(e.target.value as AnalyticsScoreType)
              }
            >
              <option value="scratch">Scratch</option>
              <option value="handicap">Handicap</option>
              <option value="total">Total</option>
            </select>
          </Filter>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" onClick={exportCsv}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              onClick={() => setReload((n) => n + 1)}
              disabled={loading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          title="Players in view"
          value={String(players.length)}
          note={`${scopedSessions.length} sessions selected`}
          icon={UsersRound}
        />
        <Metric
          title="League average"
          value={players.length ? formatAverage(leagueAverage) : '—'}
          note="Mean rolling scratch average"
          icon={Activity}
        />
        <Metric
          title="Incomplete matches"
          value={String(selectedIncompleteMatches)}
          note={`${selectedIncompleteGames} missing game entries in selection`}
          icon={Activity}
        />
        <Metric
          title="Largest average movement"
          value={
            ranking.length
              ? `${ranking.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0].delta > 0 ? '+' : ''}${formatAverage(ranking.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0].delta)}`
              : '—'
          }
          note="First to latest in selected period"
          icon={Activity}
        />
      </div>

      <Card className={ANALYTICS_CARD_CLASS}>
        <CardHeader className="pb-2">
          <CardTitle>Compare two periods</CardTitle>
          <CardDescription>
            Compare each player’s rolling average at the end of two week ranges.
            Automatic ranges split the selected block into earlier and later
            sessions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/5 bg-black/10 p-3">
              <span className="col-span-2 text-xs font-semibold text-violet-200">
                Period A
              </span>
              <PeriodSelect
                label="From"
                value={periodAFrom}
                sessions={sessions}
                autoLabel="First session"
                onChange={setPeriodAFrom}
              />
              <PeriodSelect
                label="To"
                value={periodATo}
                sessions={sessions}
                autoLabel="Midpoint"
                onChange={setPeriodATo}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/5 bg-black/10 p-3">
              <span className="col-span-2 text-xs font-semibold text-cyan-200">
                Period B
              </span>
              <PeriodSelect
                label="From"
                value={periodBFrom}
                sessions={sessions}
                autoLabel="After midpoint"
                onChange={setPeriodBFrom}
              />
              <PeriodSelect
                label="To"
                value={periodBTo}
                sessions={sessions}
                autoLabel="Latest session"
                onChange={setPeriodBTo}
              />
            </div>
          </div>
          {periodComparison.length ? (
            <PeriodComparisonChart
              rows={periodComparison}
              scoreType={scoreType}
              labelA={
                periodA.length
                  ? `${periodA[0].label} – ${periodA[periodA.length - 1].label}`
                  : 'Period A'
              }
              labelB={
                periodB.length
                  ? `${periodB[0].label} – ${periodB[periodB.length - 1].label}`
                  : 'Period B'
              }
              onSelect={(id) => setDetailId(id)}
            />
          ) : (
            <Empty>
              Choose two distinct ranges with players who have saved scores in
              both periods.
            </Empty>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card className={`${ANALYTICS_CARD_CLASS} xl:col-span-2`}>
          <CardHeader className="pb-2">
            <CardTitle>Player trends</CardTitle>
            <CardDescription>
              Compare up to five players. Pick one chart at a time to keep this
              view compact.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <label className="flex max-w-xs items-center gap-2 text-xs text-slate-400">
              Compare within team
              <select
                className="h-9 min-w-0 flex-1 rounded-md border border-white/10 bg-[#0b0912] px-2 text-xs text-slate-200 outline-none focus:border-violet-400"
                value={trendTeamFilter}
                onChange={(event) => {
                  setTrendTeamFilter(event.target.value);
                  setCompareIds([]);
                }}
              >
                <option value="all">All teams</option>
                {(data?.teamNames ?? []).map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
            </label>
            <div className="relative flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#0b0912] p-2">
              {compareIds.map((id, index) => {
                const player = players.find((item) => item.id === id);
                return player ? (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-xs text-slate-200"
                  >
                    <i
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor:
                          ANALYTICS_COLORS[index % ANALYTICS_COLORS.length],
                      }}
                    />
                    {player.name}
                    <button
                      type="button"
                      aria-label={`Remove ${player.name}`}
                      onClick={() => toggleCompare(id)}
                      className="ml-1 rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ) : null;
              })}
              <button
                type="button"
                onClick={() => setCompareOpen((open) => !open)}
                disabled={compareIds.length >= 5}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-violet-300 hover:bg-violet-400/10 disabled:opacity-40"
              >
                + Add player {compareIds.length}/5
              </button>
              {compareOpen && (
                <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-lg border border-white/10 bg-[#17131f] p-2 shadow-xl">
                  <div className="flex items-center gap-2 rounded-md border border-white/10 px-2">
                    <Search className="h-4 w-4 text-slate-500" />
                    <input
                      autoFocus
                      value={compareSearch}
                      onChange={(event) => setCompareSearch(event.target.value)}
                      placeholder="Search players or teams"
                      className="h-9 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                    />
                    <button
                      type="button"
                      aria-label="Close player selector"
                      onClick={() => {
                        setCompareOpen(false);
                        setCompareSearch('');
                      }}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      Done
                    </button>
                  </div>
                  <div className="mt-2 max-h-40 overflow-y-auto">
                    {compareChoices.length ? (
                      compareChoices.map((player) => (
                        <button
                          key={player.id}
                          type="button"
                          onClick={() => {
                            toggleCompare(player.id);
                            setCompareSearch('');
                          }}
                          className="flex w-full justify-between rounded-md px-2 py-2 text-left text-sm hover:bg-white/[0.06]"
                        >
                          <span className="text-slate-200">{player.name}</span>
                          <span className="text-xs text-slate-500">
                            {player.team}
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="p-2 text-xs text-slate-500">
                        No matching players.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1 rounded-lg bg-black/20 p-1">
              {(['average', 'handicap', 'score'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setTrendView(view)}
                  className={`rounded-md px-3 py-1.5 text-xs capitalize transition ${trendView === view ? 'bg-violet-500/20 text-violet-200' : 'text-slate-400 hover:text-white'}`}
                >
                  {view === 'score' ? `${scoreType} score` : view}
                </button>
              ))}
            </div>
            {compareRows.length ? (
              <>
                {trendView === 'average' ? (
                  <TrendChart rows={compareRows} onSelect={setDetailId} />
                ) : trendView === 'handicap' ? (
                  <HandicapChart rows={compareRows} onSelect={setDetailId} />
                ) : (
                  <ScoreChart
                    rows={compareRows}
                    scoreType={scoreType}
                    onSelect={setDetailId}
                  />
                )}
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  {compareRows.map((p, i) => (
                    <span
                      key={p.id}
                      className="flex items-center gap-1 text-slate-300"
                    >
                      <i
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor:
                            ANALYTICS_COLORS[i % ANALYTICS_COLORS.length],
                        }}
                      />
                      {p.name}
                    </span>
                  ))}
                  {trendView === 'average' && (
                    <span className="text-slate-500">
                      Dashed line: league average
                    </span>
                  )}
                </div>
              </>
            ) : (
              <Empty>Select players above to compare their trends.</Empty>
            )}
          </CardContent>
        </Card>
        <Card className={ANALYTICS_CARD_CLASS}>
          <CardHeader className="pb-2">
            <CardTitle>Performance by {scoreType}</CardTitle>
            <CardDescription>
              Highest game, series, average and sample size.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-0">
            {ranking
              .slice()
              .sort((a, b) => b.highGame - a.highGame)
              .slice(0, 8)
              .map((p, i) => (
                <button
                  key={p.playerId}
                  onClick={() => setDetailId(p.playerId)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2 text-left hover:bg-white/[0.05]"
                >
                  <span className="min-w-0 truncate text-sm font-medium text-white">
                    {i + 1}. {p.playerName}
                    <small className="block text-slate-500">{p.teamName}</small>
                  </span>
                  <span className="shrink-0 text-right text-xs">
                    <b className="text-white">{fmt(p.highGame)}</b>
                    <small className="block text-slate-500">High game</small>
                  </span>
                  <span className="shrink-0 text-right text-xs">
                    <b className="text-white">{fmt(p.highSeries)}</b>
                    <small className="block text-slate-500">
                      Series · {p.sample}g
                    </small>
                  </span>
                </button>
              ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className={ANALYTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle>Player performance lists</CardTitle>
            <CardDescription>
              Improvement/decline compares rolling average between first and
              latest selected sessions. Consistency uses standard deviation of
              game scores.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <RankList
              title="Most improved"
              rows={ranking
                .slice()
                .sort((a, b) => b.delta - a.delta)
                .slice(0, 5)}
              value={(p) =>
                `${p.delta >= 0 ? '+' : ''}${formatAverage(p.delta)} avg`
              }
            />
            <RankList
              title="Largest decline"
              rows={ranking
                .slice()
                .sort((a, b) => a.delta - b.delta)
                .slice(0, 5)}
              value={(p) => `${formatAverage(p.delta)} avg`}
            />
            <RankList
              title="Most consistent"
              rows={ranking
                .slice()
                .sort((a, b) => a.deviation - b.deviation)
                .slice(0, 5)}
              value={(p) => `±${fmt(p.deviation)} pins`}
            />
            <RankList
              title="Top averages"
              rows={ranking
                .slice()
                .sort((a, b) => b.average - a.average)
                .slice(0, 5)}
              value={(p) => formatAverage(p.average)}
            />
          </CardContent>
        </Card>
        <Card className={ANALYTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle>Change alerts & completeness</CardTitle>
            <CardDescription>
              Average or handicap changes by {alertThreshold}+ pins between
              played sessions.
            </CardDescription>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              Alert at
              <input
                type="number"
                min={1}
                max={300}
                value={alertThreshold}
                onChange={(event) =>
                  setAlertThreshold(
                    Math.max(1, Number(event.target.value) || 1),
                  )
                }
                className="h-8 w-20 rounded-md border border-white/10 bg-[#0b0912] px-2 text-sm text-white outline-none focus:border-violet-400"
                aria-label="Alert change threshold in pins"
              />
              pins
            </label>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {alerts.length ? (
                alerts.map((a, i) => (
                  <div
                    key={`${a.row.key}-${i}`}
                    className="flex justify-between gap-3 rounded-lg bg-white/[0.03] p-3 text-sm"
                  >
                    <span>
                      {a.row.playerName} · {a.kind} · B{a.row.blockNumber}, W
                      {a.row.week}
                    </span>
                    <b
                      className={
                        a.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }
                    >
                      {a.delta > 0 ? '+' : ''}
                      {formatAverage(a.delta)}
                    </b>
                  </div>
                ))
              ) : (
                <Empty>No large changes in the selected period.</Empty>
              )}
            </div>
            <div className="border-t border-white/10 pt-3">
              <p className="mb-2 text-sm font-semibold">Missing scores</p>
              {filteredRows.some((r) => r.missingGames > 0) ? (
                filteredRows
                  .filter((r) => r.missingGames > 0)
                  .map((r) => (
                    <p key={r.key} className="text-sm text-amber-200">
                      {r.playerName} · {r.teamName} · W{r.week}:{' '}
                      {r.missingGames} of {data?.gamesPerWeek} games missing
                    </p>
                  ))
              ) : (
                <p className="text-sm text-slate-400">
                  No partial player score rows found. Incomplete scheduled
                  matches: {data?.incompleteMatches ?? 0}.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className={ANALYTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle>Score distribution</CardTitle>
            <CardDescription>
              Game-score ranges for the selected Scratch/Handicap/Total view.
              The sample count reflects recorded games in the filtered period.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DistributionChart
              buckets={scoreDistribution}
              scoreType={scoreType}
            />
          </CardContent>
        </Card>
        <Card className={ANALYTICS_CARD_CLASS}>
          <CardHeader>
            <CardTitle>Team average comparison</CardTitle>
            <CardDescription>
              Average rolling player average within each team. Select a bar to
              filter the page to that team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TeamBarChart
              rows={teamChartRows}
              onSelect={(team) =>
                setTeamFilter(teamFilter === team ? 'all' : team)
              }
            />
          </CardContent>
        </Card>
        <Card className={`${ANALYTICS_CARD_CLASS} xl:col-span-2`}>
          <CardHeader>
            <CardTitle>Score consistency range</CardTitle>
            <CardDescription>
              Each bar shows the player’s lowest to highest game in the selected
              score type and period. Shorter ranges indicate steadier scores.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ConsistencyChart
              rows={ranking
                .slice()
                .sort((a, b) => a.deviation - b.deviation)
                .slice(0, 10)}
            />
          </CardContent>
        </Card>
      </div>

      <Card className={ANALYTICS_CARD_CLASS}>
        <CardHeader>
          <CardTitle>Team breakdown</CardTitle>
          <CardDescription>
            Player averages and aggregate pins by team within the selected
            period. Use the team filter above to focus a roster.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teamBreakdown.map((team) => (
            <Snapshot
              key={team.team}
              label={team.team}
              value={`${formatAverage(team.average)} avg`}
              detail={`${team.count} players · ${fmt(team.scratch)} scratch · ${fmt(team.total)} total`}
            />
          ))}
        </CardContent>
      </Card>

      <Card className={ANALYTICS_CARD_CLASS}>
        <CardHeader>
          <CardTitle>Player history</CardTitle>
          <CardDescription>
            Click a player for weekly scratch, handicap, total, average, change
            from previous week, league comparison, game scores and personal
            records. Averages use all saved games cumulatively.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  {[
                    ['Player', 'playerName'],
                    ['Team', 'teamName'],
                    ['Games', 'sample'],
                    ['Points', 'points'],
                    ['Total', 'total'],
                    ['Scratch', 'scratchTotal'],
                    ['Average', 'average'],
                    ['Hdp', 'handicap'],
                    ['High GH', 'highGame'],
                    ['High SH', 'highSeries'],
                    ['Spread', 'deviation'],
                  ].map(([heading, key]) => (
                    <th key={key} className="px-3 py-2">
                      <button
                        type="button"
                        className="whitespace-nowrap hover:text-white"
                        aria-label={`Sort by ${heading} ${historySort.key === key && historySort.direction === 'asc' ? 'descending' : 'ascending'}`}
                        onClick={() =>
                          setHistorySort((current) => ({
                            key,
                            direction:
                              current.key === key && current.direction === 'asc'
                                ? 'desc'
                                : 'asc',
                          }))
                        }
                      >
                        {heading}{' '}
                        {historySort.key === key
                          ? historySort.direction === 'asc'
                            ? '↑'
                            : '↓'
                          : '↕'}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedRanking.map((p) => (
                  <tr
                    key={p.playerId}
                    onClick={() => setDetailId(p.playerId)}
                    className={`cursor-pointer border-t border-white/5 hover:bg-white/[0.04] ${detailId === p.playerId ? 'bg-violet-500/10' : ''}`}
                  >
                    <td className="px-3 py-3 font-medium text-white">
                      {p.playerName}
                    </td>
                    <td className="px-3 py-3">{p.teamName}</td>
                    <td className="px-3 py-3">{p.sample}</td>
                    <td className="px-3 py-3">{Math.round(p.points)}</td>
                    <td className="px-3 py-3">{fmt(p.total)}</td>
                    <td className="px-3 py-3">{fmt(p.scratchTotal)}</td>
                    <td className="px-3 py-3">{formatAverage(p.average)}</td>
                    <td className="px-3 py-3">{p.handicap}</td>
                    <td className="px-3 py-3">{fmt(p.highGame)}</td>
                    <td className="px-3 py-3">{fmt(p.highSeries)}</td>
                    <td className="px-3 py-3">±{fmt(p.deviation)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selectedPlayerRows.length > 0 && (
            <div className="rounded-xl border border-violet-300/10 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-white">
                    {selectedPlayerRows[0].playerName} ·{' '}
                    {selectedPlayerRows[0].teamName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Personal records · league reference{' '}
                    {formatAverage(
                      selectedPlayerRows[selectedPlayerRows.length - 1]
                        .leagueAverage,
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={exportPlayerCsv}>
                    <Download className="mr-2 h-4 w-4" />
                    Export player
                  </Button>
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="mr-2 h-4 w-4" />
                    Print report
                  </Button>
                </div>
              </div>
              <div className="mb-3 grid gap-3 sm:grid-cols-3">
                <Snapshot
                  label="Best game"
                  value={fmt(
                    Math.max(...selectedPlayerRows.flatMap((r) => r.games)),
                  )}
                  detail="Scratch high game"
                />
                <Snapshot
                  label="Best series"
                  value={fmt(
                    Math.max(...selectedPlayerRows.map((r) => r.scratch)),
                  )}
                  detail="Scratch high series"
                />
                <Snapshot
                  label="Best average"
                  value={formatAverage(
                    Math.max(...selectedPlayerRows.map((r) => r.average)),
                  )}
                  detail="Rolling average"
                />
              </div>
              <div className="mb-4 rounded-lg border border-white/5 bg-black/10 p-3">
                <p className="mb-2 text-xs font-medium text-slate-300">
                  This player’s weekly trend
                </p>
                {trendView === 'average' ? (
                  <TrendChart
                    rows={[
                      {
                        id: detailId,
                        name: selectedPlayerRows[0].playerName,
                        rows: selectedPlayerRows,
                      },
                    ]}
                    onSelect={setDetailId}
                  />
                ) : trendView === 'handicap' ? (
                  <HandicapChart
                    rows={[
                      {
                        id: detailId,
                        name: selectedPlayerRows[0].playerName,
                        rows: selectedPlayerRows,
                      },
                    ]}
                    onSelect={setDetailId}
                  />
                ) : (
                  <ScoreChart
                    rows={[
                      {
                        id: detailId,
                        name: selectedPlayerRows[0].playerName,
                        rows: selectedPlayerRows,
                      },
                    ]}
                    scoreType={scoreType}
                    onSelect={setDetailId}
                  />
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left text-sm">
                  <thead className="text-xs text-slate-500">
                    <tr>
                      <th className="p-2">Session</th>
                      <th className="p-2">Games</th>
                      <th className="p-2">Scratch</th>
                      <th className="p-2">HDC</th>
                      <th className="p-2">Total</th>
                      <th className="p-2">Average</th>
                      <th className="p-2">vs league</th>
                      <th className="p-2">High game</th>
                      <th className="p-2">High series</th>
                      <th className="p-2">Sample</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPlayerRows.map((r, i) => (
                      <tr key={r.key} className="border-t border-white/5">
                        <td className="p-2">
                          B{r.blockNumber} · W{r.week}
                          {r.date ? ` · ${r.date}` : ''}
                          {r.missingGames > 0 && (
                            <span className="ml-2 text-amber-300">
                              Incomplete
                            </span>
                          )}
                        </td>
                        <td className="p-2">
                          {r.games.map((game, n) => (
                            <span key={n} className="mr-2">
                              {n + 1}:{game}
                            </span>
                          ))}
                        </td>
                        <td className="p-2">{fmt(r.scratch)}</td>
                        <td className="p-2">
                          {r.handicap}
                          {i > 0 && (
                            <span className="ml-1 text-slate-500">
                              (
                              {r.handicap - selectedPlayerRows[i - 1].handicap >
                              0
                                ? '+'
                                : ''}
                              {r.handicap - selectedPlayerRows[i - 1].handicap})
                            </span>
                          )}
                        </td>
                        <td className="p-2">{fmt(r.total)}</td>
                        <td className="p-2">
                          {formatAverage(r.average)}
                          {i > 0 && (
                            <span className="ml-1 text-slate-500">
                              (
                              {r.average - selectedPlayerRows[i - 1].average >=
                              0
                                ? '+'
                                : ''}
                              {formatAverage(
                                r.average - selectedPlayerRows[i - 1].average,
                              )}
                              )
                            </span>
                          )}
                        </td>
                        <td className="p-2">
                          {formatAverage(r.average - r.leagueAverage)}
                        </td>
                        <td className="p-2">{fmt(Math.max(...r.games))}</td>
                        <td className="p-2">
                          {fmt(scoreType === 'scratch' ? r.scratch : r.total)}
                        </td>
                        <td className="p-2">
                          {r.games.length}/{data?.gamesPerWeek}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Filter({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="min-w-[135px] flex-1 text-xs text-slate-400">
      {label}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}
function PeriodSelect({
  label,
  value,
  sessions,
  autoLabel,
  onChange,
}: {
  label: string;
  value: string;
  sessions: AnalyticsSession[];
  autoLabel: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-[11px] text-slate-500">
      {label}
      <select
        className="mt-1 h-8 w-full rounded-md border border-white/10 bg-[#0b0912] px-2 text-xs text-slate-200 outline-none focus:border-violet-400"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="auto">{autoLabel}</option>
        {sessions.map((session) => (
          <option key={session.key} value={session.key}>
            {session.label}
          </option>
        ))}
      </select>
    </label>
  );
}
function Metric({
  title,
  value,
  note,
  icon: Icon,
}: {
  title: string;
  value: string;
  note: string;
  icon: typeof Activity;
}) {
  return (
    <Card className={ANALYTICS_CARD_CLASS}>
      <CardContent className="flex gap-3 p-4">
        <div className="rounded-lg bg-violet-500/10 p-2 text-violet-300">
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-slate-400">{title}</p>
          <p className="text-xl font-semibold text-white">{value}</p>
          <p className="text-xs text-slate-500">{note}</p>
        </div>
      </CardContent>
    </Card>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-white/10 p-4 text-sm text-slate-500">
      {children}
    </p>
  );
}
type Ranked = AnalyticsPlayerSession & {
  delta: number;
  deviation: number;
  lowGame: number;
  highGame: number;
  highSeries: number;
  sample: number;
};
type PeriodComparisonItem = {
  id: string;
  name: string;
  team: string;
  average: number;
  handicap: number;
  score: number;
  games: number;
  averageB: number;
  scoreB: number;
  handicapB: number;
  gamesB: number;
};
function PeriodComparisonChart({
  rows,
  labelA,
  labelB,
  scoreType,
  onSelect,
}: {
  rows: PeriodComparisonItem[];
  labelA: string;
  labelB: string;
  scoreType: AnalyticsScoreType;
  onSelect: (id: string) => void;
}) {
  const max = Math.max(
    1,
    ...rows.flatMap((row) => [row.average, row.averageB]),
  );
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3 text-[11px] text-slate-400">
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded bg-violet-400" />A · {labelA}
        </span>
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded bg-cyan-400" />B · {labelB}
        </span>
      </div>
      <div className="max-h-64 space-y-2 overflow-y-auto">
        {rows.map((row) => {
          const delta = row.averageB - row.average;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => onSelect(row.id)}
              className="grid w-full grid-cols-[minmax(75px,1fr)_3fr_auto] items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-white/[0.04]"
            >
              <span className="truncate text-xs text-slate-300">
                {row.name}
                <small className="block text-slate-500">{row.team}</small>
              </span>
              <span className="space-y-1">
                <i
                  className="block h-2 rounded bg-violet-400"
                  style={{ width: `${(row.average / max) * 100}%` }}
                />
                <i
                  className="block h-2 rounded bg-cyan-400"
                  style={{ width: `${(row.averageB / max) * 100}%` }}
                />
              </span>
              <span
                className={`min-w-24 text-right text-xs ${delta >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}
              >
                {delta > 0 ? '+' : ''}
                {formatAverage(delta)}
                <small className="block text-slate-500">
                  {formatAverage(row.average)} → {formatAverage(row.averageB)}
                </small>
                <small className="block text-slate-500">
                  HDC {row.handicap}→{row.handicapB} · {scoreType}{' '}
                  {fmt(row.score)}→{fmt(row.scoreB)}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-slate-500">
        Click a player row to open their details. Period bars compare the
        rolling average; labels include handicap and selected score totals.
      </p>
    </div>
  );
}
function RankList({
  title,
  rows,
  value,
}: {
  title: string;
  rows: Ranked[];
  value: (p: Ranked) => string;
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-white">{title}</h3>
      {rows.length ? (
        rows.map((p, i) => (
          <div
            key={p.playerId}
            className="flex justify-between gap-2 border-b border-white/5 py-2 text-sm"
          >
            <span className="truncate">
              {i + 1}. {p.playerName}
            </span>
            <b className="shrink-0 text-slate-200">{value(p)}</b>
          </div>
        ))
      ) : (
        <p className="text-xs text-slate-500">No score data in selection.</p>
      )}
    </div>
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
    <div className="rounded-lg bg-white/[0.03] p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-white">{value}</p>
      <p className="text-xs text-slate-500">{detail}</p>
    </div>
  );
}
function DistributionChart({
  buckets,
  scoreType,
}: {
  buckets: Array<{ label: string; count: number }>;
  scoreType: AnalyticsScoreType;
}) {
  const max = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <div>
      <div className="flex h-56 items-end gap-3 border-b border-l border-white/10 px-3 pb-7 pt-5">
        {buckets.map((b, i) => (
          <div
            key={b.label}
            className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="text-xs text-slate-300">{b.count}</span>
            <div
              className="w-full max-w-14 rounded-t-md"
              style={{
                height: `${Math.max(b.count ? 4 : 0, (b.count / max) * 78)}%`,
                backgroundColor: ANALYTICS_COLORS[i % ANALYTICS_COLORS.length],
              }}
              title={`${b.count} games in ${b.label}`}
            />
            <span className="text-center text-[10px] text-slate-500">
              {b.label}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {buckets.reduce((sum, b) => sum + b.count, 0)} recorded games ·{' '}
        {scoreType} view
      </p>
    </div>
  );
}
function TeamBarChart({
  rows,
  onSelect,
}: {
  rows: Array<{ team: string; average: number; count: number }>;
  onSelect: (team: string) => void;
}) {
  const max = Math.max(1, ...rows.map((r) => r.average));
  return rows.length ? (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <button
          key={row.team}
          onClick={() => onSelect(row.team)}
          className="grid w-full grid-cols-[minmax(90px,1fr)_3fr_auto] items-center gap-3 text-left"
        >
          <span className="truncate text-sm text-slate-300">{row.team}</span>
          <span className="h-5 overflow-hidden rounded bg-white/[0.04]">
            <span
              className="block h-full rounded"
              style={{
                width: `${(row.average / max) * 100}%`,
                backgroundColor: ANALYTICS_COLORS[i % ANALYTICS_COLORS.length],
              }}
            />
          </span>
          <span className="min-w-20 text-right text-sm text-white">
            {formatAverage(row.average)}
            <small className="ml-1 text-slate-500">({row.count})</small>
          </span>
        </button>
      ))}
    </div>
  ) : (
    <Empty>No team scores in this selection.</Empty>
  );
}
function ConsistencyChart({ rows }: { rows: Ranked[] }) {
  const low = rows.length ? Math.min(...rows.map((r) => r.lowGame)) : 0;
  const high = Math.max(low + 1, ...rows.map((r) => r.highGame));
  const span = Math.max(1, high - low);
  return rows.length ? (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div
          key={row.playerId}
          className="grid grid-cols-[minmax(90px,1fr)_3fr_auto] items-center gap-3"
        >
          <span className="truncate text-sm text-slate-300">
            {row.playerName}
          </span>
          <div className="relative h-5 rounded bg-white/[0.04]">
            <span
              className="absolute top-1/2 h-2 -translate-y-1/2 rounded"
              style={{
                left: `${((row.lowGame - low) / span) * 100}%`,
                width: `${Math.max(1, ((row.highGame - row.lowGame) / span) * 100)}%`,
                backgroundColor: ANALYTICS_COLORS[i % ANALYTICS_COLORS.length],
              }}
            />
            <i
              className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded bg-white"
              style={{ left: `${((row.lowGame - low) / span) * 100}%` }}
            />
            <i
              className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded bg-white"
              style={{ left: `${((row.highGame - low) / span) * 100}%` }}
            />
          </div>
          <span className="min-w-28 text-right text-xs text-slate-400">
            {fmt(row.lowGame)}–{fmt(row.highGame)} · σ {fmt(row.deviation)}
          </span>
        </div>
      ))}
    </div>
  ) : (
    <Empty>No games in this selection.</Empty>
  );
}
function TrendChart({
  rows,
  onSelect,
}: {
  rows: Array<{ id: string; name: string; rows: AnalyticsPlayerSession[] }>;
  onSelect: (playerId: string) => void;
}) {
  const max = Math.max(
    1,
    ...rows.flatMap((p) => p.rows.flatMap((r) => [r.average, r.leagueAverage])),
  );
  const points = (values: number[]) =>
    values
      .map(
        (v, i) =>
          `${values.length <= 1 ? 50 : 5 + (i * 90) / (values.length - 1)},${95 - (v / max) * 85}`,
      )
      .join(' ');
  const leagueRows = rows[0]?.rows ?? [];
  return (
    <div>
      <div className="relative h-64 rounded-lg bg-black/10 p-2">
        <div className="absolute inset-x-3 top-2 flex justify-between text-[10px] text-slate-600">
          <span>{fmt(max)}</span>
          <span>{fmt(max / 2)}</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M4 15 H98 M4 55 H98 M4 95 H98"
            stroke="rgba(255,255,255,.08)"
            strokeDasharray="1 1"
          />
          <polyline
            points={points(leagueRows.map((r) => r.leagueAverage))}
            fill="none"
            stroke="#94a3b8"
            strokeDasharray="3 2"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
          {rows.map((p, i) => (
            <g key={p.id}>
              <polyline
                points={points(p.rows.map((r) => r.average))}
                fill="none"
                stroke={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              {p.rows.map((r, j) => (
                <circle
                  key={r.key}
                  cx={
                    p.rows.length <= 1 ? 50 : 5 + (j * 90) / (p.rows.length - 1)
                  }
                  cy={95 - (r.average / max) * 85}
                  r="1.5"
                  fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer"
                  onClick={() => onSelect(p.id)}
                  onKeyDown={(event) => event.key === 'Enter' && onSelect(p.id)}
                >
                  <title>
                    {p.name}: {formatAverage(r.average)} · league{' '}
                    {formatAverage(r.leagueAverage)} · Block {r.blockNumber},
                    Week {r.week}
                  </title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
        <div className="absolute inset-x-3 bottom-1 flex justify-between text-[10px] text-slate-500">
          <span>Selected sessions</span>
          <span>Solid: player average · dashed: league average</span>
        </div>
      </div>
    </div>
  );
}
function HandicapChart({
  rows,
  onSelect,
}: {
  rows: Array<{ id: string; name: string; rows: AnalyticsPlayerSession[] }>;
  onSelect: (playerId: string) => void;
}) {
  const max = Math.max(
    1,
    ...rows.flatMap((p) => p.rows.map((r) => r.handicap)),
  );
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-slate-300">
        Handicap by week · dots mark the saved session handicap
      </p>
      <div className="relative h-36 rounded-lg bg-black/10 p-2">
        <div className="absolute inset-x-3 top-1 flex justify-between text-[10px] text-slate-600">
          <span>{max}</span>
          <span>{fmt(max / 2)}</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M4 15 H98 M4 55 H98 M4 95 H98"
            stroke="rgba(255,255,255,.08)"
            strokeDasharray="1 1"
          />
          {rows.map((p, i) => (
            <g key={p.id}>
              <polyline
                points={p.rows
                  .map(
                    (r, j) =>
                      `${p.rows.length <= 1 ? 50 : 5 + (j * 90) / (p.rows.length - 1)},${95 - (r.handicap / max) * 85}`,
                  )
                  .join(' ')}
                fill="none"
                stroke={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              {p.rows.map((r, j) => (
                <circle
                  key={r.key}
                  cx={
                    p.rows.length <= 1 ? 50 : 5 + (j * 90) / (p.rows.length - 1)
                  }
                  cy={95 - (r.handicap / max) * 85}
                  r="2"
                  fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer"
                  onClick={() => onSelect(p.id)}
                  onKeyDown={(event) => event.key === 'Enter' && onSelect(p.id)}
                >
                  <title>
                    {p.name}: HDC {r.handicap} · B{r.blockNumber} W{r.week}
                  </title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
function ScoreChart({
  rows,
  scoreType,
  onSelect,
}: {
  rows: Array<{ id: string; name: string; rows: AnalyticsPlayerSession[] }>;
  scoreType: AnalyticsScoreType;
  onSelect: (playerId: string) => void;
}) {
  const values = rows.flatMap((p) =>
    p.rows.map((r) => getAnalyticsScore(r, scoreType)),
  );
  const max = Math.max(1, ...values);
  return (
    <div>
      <p className="mb-1 text-xs font-medium capitalize text-slate-300">
        {scoreType} points per session · filter affects comparisons and
        performance lists
      </p>
      <div className="relative h-36 rounded-lg bg-black/10 p-2">
        <div className="absolute inset-x-3 top-1 flex justify-between text-[10px] text-slate-600">
          <span>{fmt(max)}</span>
          <span>{fmt(max / 2)}</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <path
            d="M4 15 H98 M4 55 H98 M4 95 H98"
            stroke="rgba(255,255,255,.08)"
            strokeDasharray="1 1"
          />
          {rows.map((p, i) => (
            <g key={p.id}>
              <polyline
                points={p.rows
                  .map(
                    (r, j) =>
                      `${p.rows.length <= 1 ? 50 : 5 + (j * 90) / (p.rows.length - 1)},${95 - (getAnalyticsScore(r, scoreType) / max) * 85}`,
                  )
                  .join(' ')}
                fill="none"
                stroke={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              {p.rows.map((r, j) => (
                <circle
                  key={r.key}
                  cx={
                    p.rows.length <= 1 ? 50 : 5 + (j * 90) / (p.rows.length - 1)
                  }
                  cy={95 - (getAnalyticsScore(r, scoreType) / max) * 85}
                  r="2"
                  fill={ANALYTICS_COLORS[i % ANALYTICS_COLORS.length]}
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer"
                  onClick={() => onSelect(p.id)}
                  onKeyDown={(event) => event.key === 'Enter' && onSelect(p.id)}
                >
                  <title>
                    {p.name}: {fmt(getAnalyticsScore(r, scoreType))} {scoreType}{' '}
                    · B{r.blockNumber} W{r.week}
                  </title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
