export const HISTORY_LABELS: Record<string, string> = {
  average: 'HANDICAP.HISTORY_ENTRY.FIELDS.average',
  men_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.men_handicap',
  women_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.women_handicap',
  men_max_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.men_max_handicap',
  women_max_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.women_max_handicap',
  men_maximum: 'HANDICAP.HISTORY_ENTRY.FIELDS.men_maximum',
  ladies_maximum: 'HANDICAP.HISTORY_ENTRY.FIELDS.ladies_maximum',
  enable_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.enable_handicap',
  calculation_method: 'HANDICAP.HISTORY_ENTRY.FIELDS.calculation_method',
  base_average: 'HANDICAP.HISTORY_ENTRY.FIELDS.base_average',
  handicap_percentage: 'HANDICAP.HISTORY_ENTRY.FIELDS.handicap_percentage',
  games_for_average: 'HANDICAP.HISTORY_ENTRY.FIELDS.games_for_average',
  round_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.round_handicap',
  promote_handicap: 'HANDICAP.HISTORY_ENTRY.FIELDS.promote_handicap',
  league_id: 'HANDICAP.HISTORY_ENTRY.FIELDS.league_id',
  id: 'HANDICAP.HISTORY_ENTRY.FIELDS.id',
  created_at: 'HANDICAP.HISTORY_ENTRY.FIELDS.created_at',
  updated_at: 'HANDICAP.HISTORY_ENTRY.FIELDS.updated_at',
};

export type SortField = 'average' | 'men_handicap' | 'women_handicap';

export type SortDirection = 'asc' | 'desc';

export type RangeFilters = {
  averageMin: string;
  averageMax: string;
  menMin: string;
  menMax: string;
  womenMin: string;
  womenMax: string;
};

export const emptyRanges: RangeFilters = {
  averageMin: '',
  averageMax: '',
  menMin: '',
  menMax: '',
  womenMin: '',
  womenMax: '',
};

export const HANDICAP_RANGE_GROUPS = [
  {
    title: 'HANDICAP.FILTERS.RANGES.AVERAGE',
    minKey: 'averageMin',
    maxKey: 'averageMax',
  },
  {
    title: 'HANDICAP.FILTERS.RANGES.MEN_HANDICAP',
    minKey: 'menMin',
    maxKey: 'menMax',
  },
  {
    title: 'HANDICAP.FILTERS.RANGES.WOMEN_HANDICAP',
    minKey: 'womenMin',
    maxKey: 'womenMax',
  },
] as const;
