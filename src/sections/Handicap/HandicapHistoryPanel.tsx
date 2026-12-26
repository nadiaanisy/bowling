import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import HistoryEntry from './HistoryEntry';
import { UseHook } from '../../utils/hooks';
import { Button } from '../../components/button';
import {
  History,
  RefreshCw
} from 'lucide-react';
import { getHandicapChangeHistory } from '../../utils/api/getHandicapChangeHistory';

type HistoryRow = Awaited<ReturnType<typeof getHandicapChangeHistory>>[number];

interface HandicapHistoryPanelProps {
  leagueId: string | number | null;
  loading: boolean;
  error: string;
  rows: HistoryRow[];
  onRefresh: () => void;
  onRestore: (entry: HistoryRow) => void;
  restoringId: number | null;
}

/** Displays the history panel; data fetching and race protection stay in the parent. */
export function HandicapHistoryPanel({
  leagueId,
  loading,
  error,
  rows,
  onRefresh,
  onRestore,
  restoringId,
}: HandicapHistoryPanelProps) {
  const { t } = UseHook();

  return (
    <Card className="flex min-h-0 min-w-0 flex-col border-violet-300/10 bg-[#15121c]">
      <CardHeader className="shrink-0 space-y-2 p-4 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 shrink-0" />
              {t('HANDICAP.HISTORY.TITLE')}
            </CardTitle>

            <CardDescription className="mt-1 text-xs">
              {t('HANDICAP.HISTORY.DESCRIPTION')}
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading || leagueId === null}
            aria-label={t('HANDICAP.HISTORY.REFRESH')}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            <span className="sr-only">{t('HANDICAP.HISTORY.REFRESH')}</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-col px-4 pb-4 pt-0">
        {leagueId === null ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('HANDICAP.HISTORY.SELECT_LEAGUE')}
          </p>
        ) : loading ? (
          <p
            className="py-4 text-center text-xs text-muted-foreground"
            role="status"
          >
            {t('HANDICAP.HISTORY.LOADING')}
          </p>
        ) : error ? (
          <div
            className="rounded-md border border-destructive/30 p-4 text-sm text-destructive"
            role="alert"
          >
            <p>{error}</p>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={onRefresh}
            >
              {t('COMMON.RETRY')}
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">
            {t('HANDICAP.HISTORY.EMPTY')}
          </p>
        ) : (
          <div className="h-[50vh] min-h-0 space-y-2 overflow-y-auto overscroll-contain pr-1">
            {rows.map((entry) => (
              <HistoryEntry
                key={entry.id}
                entry={entry}
                onRestore={onRestore}
                restoring={restoringId === entry.id}
                restoreDisabled={restoringId !== null}
              />
            ))}

            <p className="pt-1 text-xs text-muted-foreground">
              {t('HANDICAP.HISTORY.SHOWING_COUNT')
                .replace('{{count}}', String(rows.length))
                .replace(
                  '{{plural}}',
                  rows.length === 1 ? '' : t('HANDICAP.HISTORY.PLURAL_SUFFIX'),
                )}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
