import { RotateCcw } from 'lucide-react';
import { UseHook } from '../../utils/hooks';
import { Button } from '../../components/button';
import { HISTORY_LABELS } from '../../utils/constants/handicap';
import type { HandicapChangeHistory } from '../../utils/interfaces';
import { formatHistoryValue } from '../../utils/functions/formatHistoryValue';

export default function HistoryEntry({
  entry,
  onRestore,
  restoring,
  restoreDisabled,
}: {
  entry: HandicapChangeHistory;
  onRestore: (entry: HandicapChangeHistory) => void;
  restoring: boolean;
  restoreDisabled: boolean;
}) {
  const { t } = UseHook();

  const before = entry.before_values ?? {};
  const after = entry.after_values ?? {};

  const changedKeys = Array.from(
    new Set([...Object.keys(before), ...Object.keys(after)]),
  ).filter((key) => {
    if (['id', 'league_id', 'created_at', 'updated_at'].includes(key)) {
      return false;
    }

    return formatHistoryValue(before[key]) !== formatHistoryValue(after[key]);
  });

  const entityLabel =
    entry.entity_type === 'handicap_rule'
      ? `${t('HANDICAP.HISTORY_ENTRY.HANDICAP_RULE')}${
        entry.entity_id !== null ? ` #${entry.entity_id}` : ''
      }`
      : t('HANDICAP.HISTORY_ENTRY.LEAGUE_SETTINGS');

  const actionLabel = t(
    `HANDICAP.HISTORY_ENTRY.ACTIONS.${entry.action.toUpperCase()}`,
  );

  const restoreLabel = restoring
    ? t('HANDICAP.HISTORY_ENTRY.RESTORING')
    : entry.action === 'created'
      ? t('HANDICAP.HISTORY_ENTRY.UNDO_ADD')
      : entry.action === 'deleted'
        ? t('HANDICAP.HISTORY_ENTRY.RESTORE_RULE')
        : t('HANDICAP.HISTORY_ENTRY.RESTORE_PREVIOUS_VALUES');

  return (
    <details className="rounded-md border p-3">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{entityLabel}</span>

          <span className="rounded-full border px-2 py-0.5 text-xs">
            {actionLabel}
          </span>
        </span>

        <time
          className="text-xs text-muted-foreground"
          dateTime={entry.changed_at}
        >
          {new Date(entry.changed_at).toLocaleString(undefined, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          })}
        </time>
      </summary>

      <div className="mt-3 space-y-2 text-sm">
        {changedKeys.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] text-left">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">
                    {t('HANDICAP.HISTORY_ENTRY.FIELD')}
                  </th>
                  <th className="py-2 pr-3 font-medium">
                    {t('HANDICAP.HISTORY_ENTRY.BEFORE')}
                  </th>
                  <th className="py-2 font-medium">
                    {t('HANDICAP.HISTORY_ENTRY.AFTER')}
                  </th>
                </tr>
              </thead>

              <tbody>
                {changedKeys.map((key) => (
                  <tr key={key} className="border-b last:border-0">
                    <td className="py-2 pr-3">
                      {HISTORY_LABELS[key]
                        ? t(HISTORY_LABELS[key])
                        : key.replace(/_/g, ' ')}
                    </td>

                    <td className="py-2 pr-3 break-all">
                      {formatHistoryValue(before[key])}
                    </td>

                    <td className="py-2 break-all">
                      {formatHistoryValue(after[key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted-foreground">
            {t('HANDICAP.HISTORY_ENTRY.NO_DIFFERENCES')}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {t('HANDICAP.HISTORY_ENTRY.CHANGED_BY')}:{' '}
            {entry.actor_id || t('HANDICAP.HISTORY_ENTRY.UNKNOWN_USER')} ·{' '}
            {t('HANDICAP.HISTORY_ENTRY.HISTORY_ID')}: {entry.id}
          </p>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={restoreDisabled || restoring}
            onClick={() => onRestore(entry)}
          >
            <RotateCcw
              className={`mr-2 h-3.5 w-3.5 ${restoring ? 'animate-spin' : ''}`}
            />

            {restoreLabel}
          </Button>
        </div>
      </div>
    </details>
  );
}
