import type { MatchPointsSummary } from '../../functions/scores';

const formatPoints = (value: number) =>
  Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));

export default function PointsSummary({
  result,
  source = 'system',
}: {
  result: MatchPointsSummary;
  source?: 'system' | 'recap';
}) {
  if (!result.complete) {
    return (
      <p className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-400">
        Points update as each game is completed. Series points and bonuses
        appear when all scores are entered.
      </p>
    );
  }
  return (
    <section className="space-y-2 rounded-xl border border-violet-300/15 bg-violet-500/[0.04] p-3">
      <div>
        <h4 className="text-sm font-semibold text-white">League points</h4>
        <p className="text-xs text-slate-400">
          {result.blindMatch
            ? 'Blind scores are used for comparison; only the registered team can earn points. Peterson points are included when enabled.'
            : source === 'recap'
              ? 'Official totals imported from the recap PDF.'
              : 'Calculated from the saved League Setup rules.'}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {[result.team1, result.team2].map((team) => (
          <div
            key={team.name}
            className="rounded-lg border border-white/[0.08] bg-black/15 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-white">
                {team.name}
              </span>
              <span className="font-semibold text-violet-200">
                {formatPoints(team.total)} pts
              </span>
            </div>
            {source !== 'recap' && (
              <p className="mt-1 text-xs text-slate-400">
                Team games {formatPoints(team.teamGames)} · Overall{' '}
                {formatPoints(team.teamOverall)} · Series{' '}
                {formatPoints(team.teamSeries)} · Individual{' '}
                {formatPoints(team.individual)} · Bonuses{' '}
                {formatPoints(team.bonuses)} · Peterson{' '}
                {formatPoints(team.peterson)}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
