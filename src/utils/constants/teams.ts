export const TEAM_PAGE_SIZE = 12;
export const BLIND_TEAM_NAME = 'blind';
export const TEAM_INPUT_CLASS =
  'w-full min-w-0 rounded-md border border-slate-700 bg-[#0b0c14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500';
export const TEAM_FILTER_INPUT_CLASS = TEAM_INPUT_CLASS;

export const TEAM_SETUP_RULE_KEYS = {
  maxRosterSize: 'max_roster_size',
  gradedBowlersMin: 'graded_bowlers_min',
  openBowlersMax: 'open_bowlers_max',
  openBowlersPerWeek: 'open_bowlers_per_week',
  openBowlersAllowed: 'allow_open_bowlers',
  openAverageThreshold: 'open_average_threshold',
  minimumPlayersStart: 'minimum_players_start',
  allowSubstitutes: 'allow_substitutes',
} as const;
