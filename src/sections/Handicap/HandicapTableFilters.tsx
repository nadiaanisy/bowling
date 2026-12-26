import {
  HANDICAP_RANGE_GROUPS,
  type RangeFilters,
  type SortDirection,
  type SortField,
} from '../../utils/constants/handicap';
import { UseHook } from '../../utils/hooks';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';

interface HandicapTableFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  sortField: SortField;
  onSortFieldChange: (value: SortField) => void;
  sortDirection: SortDirection;
  onSortDirectionChange: (value: SortDirection) => void;
  ranges: RangeFilters;
  onRangeChange: (key: keyof RangeFilters, value: string) => void;
  onReset: () => void;
  disabled: boolean;
  invalidRange: boolean;
  visibleCount: number;
  totalCount: number;
}

/** Displays table search, sorting, inclusive range filters, validation, and row count. */
export function HandicapTableFilters(props: HandicapTableFiltersProps) {
  const { t } = UseHook();

  const rangeTitles: Record<string, string> = {
    averageMin: t('HANDICAP.FILTERS.RANGES.AVERAGE'),
    menMin: t('HANDICAP.FILTERS.RANGES.MEN_HANDICAP'),
    womenMin: t('HANDICAP.FILTERS.RANGES.WOMEN_HANDICAP'),
  };

  return (
    <div className="mb-5 shrink-0 space-y-4">
      <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_150px_auto] md:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="handicap-search">
            {t('HANDICAP.FILTERS.SEARCH_LABEL')}
          </Label>

          <Input
            id="handicap-search"
            value={props.search}
            onChange={(event) => props.onSearchChange(event.target.value)}
            placeholder={t('HANDICAP.FILTERS.SEARCH_PLACEHOLDER')}
            disabled={props.disabled}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="handicap-sort-field">
            {t('HANDICAP.FILTERS.SORT_BY')}
          </Label>

          <select
            id="handicap-sort-field"
            value={props.sortField}
            onChange={(event) =>
              props.onSortFieldChange(event.target.value as SortField)
            }
            disabled={props.disabled}
            className="flex h-10 w-full rounded-md border border-violet-300/15 bg-[#15121c] px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
          >
            <option value="average">
              {t('HANDICAP.FILTERS.SORT_AVERAGE')}
            </option>
            <option value="men_handicap">
              {t('HANDICAP.FILTERS.SORT_MEN_HANDICAP')}
            </option>
            <option value="women_handicap">
              {t('HANDICAP.FILTERS.SORT_WOMEN_HANDICAP')}
            </option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="handicap-sort-direction">
            {t('HANDICAP.FILTERS.DIRECTION')}
          </Label>

          <select
            id="handicap-sort-direction"
            value={props.sortDirection}
            onChange={(event) =>
              props.onSortDirectionChange(event.target.value as SortDirection)
            }
            disabled={props.disabled}
            className="flex h-10 w-full rounded-md border border-violet-300/15 bg-[#15121c] px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
          >
            <option value="asc">{t('HANDICAP.FILTERS.ASCENDING')}</option>
            <option value="desc">{t('HANDICAP.FILTERS.DESCENDING')}</option>
          </select>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={props.onReset}
          disabled={props.disabled}
        >
          <span className="mr-2">↺</span>
          {t('HANDICAP.FILTERS.RESET')}
        </Button>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">
          {t('HANDICAP.FILTERS.RANGE_TITLE')}
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HANDICAP_RANGE_GROUPS.map(({ minKey, maxKey }) => (
            <div
              key={minKey}
              className="space-y-2 rounded-xl border border-violet-300/10 bg-white/[0.02] p-3"
            >
              <p className="text-sm font-medium text-violet-100">
                {rangeTitles[minKey]}
              </p>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor={`handicap-${minKey}`}>
                    {t('HANDICAP.FILTERS.MIN')}
                  </Label>

                  <Input
                    id={`handicap-${minKey}`}
                    type="number"
                    min="0"
                    step="any"
                    value={props.ranges[minKey]}
                    onChange={(event) =>
                      props.onRangeChange(minKey, event.target.value)
                    }
                    placeholder={t('HANDICAP.FILTERS.NO_MIN')}
                    disabled={props.disabled}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor={`handicap-${maxKey}`}>
                    {t('HANDICAP.FILTERS.MAX')}
                  </Label>

                  <Input
                    id={`handicap-${maxKey}`}
                    type="number"
                    min="0"
                    step="any"
                    value={props.ranges[maxKey]}
                    onChange={(event) =>
                      props.onRangeChange(maxKey, event.target.value)
                    }
                    placeholder={t('HANDICAP.FILTERS.NO_MAX')}
                    disabled={props.disabled}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {props.invalidRange && (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {t('HANDICAP.FILTERS.INVALID_RANGE')}
          </p>
        )}

        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {t('HANDICAP.FILTERS.SHOWING_COUNT')
            .replace('{{visible}}', String(props.visibleCount))
            .replace('{{total}}', String(props.totalCount))}

          {!props.invalidRange && props.visibleCount === 0 && (
            <> {t('HANDICAP.FILTERS.NO_RESULTS_HINT')}</>
          )}
        </p>
      </div>
    </div>
  );
}
