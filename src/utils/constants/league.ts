import type {
  BlockSetupDialogField,
  BlockSetupDialogFormValues,
  BlockSetupDialogGroup,
} from '../type';
import {
  Layers,
  CalendarDays,
  Users,
  Trophy,
  Medal,
  Gift,
  Sparkles,
  Settings2,
  ShieldCheck,
} from 'lucide-react';

export const initialLeagueSetupValues: BlockSetupDialogFormValues = {
  league_format: 'Head to Head',
  number_of_weeks: '12',
  number_of_teams: '0',
  number_of_blocks: '1',
  league_day: '',
  commencement_date: '',
  end_date: '',
  schedule_weeks: '',
  practice_time: '',
  game_start_time: '',
  late_cutoff: '',
  max_roster_size: '',
  graded_bowlers_min: '',
  open_bowlers_max: '',
  open_bowlers_per_week: '',
  allow_open_bowlers: false,
  open_average_threshold: '',
  minimum_players_start: '',
  minimum_games_qualify: '',
  minimum_series_by_deadline: '',
  eligibility_deadline_week: '',
  allow_national_elite: false,
  allow_substitutes: false,
  addition_round: false,
  new_player_handicap: '',
  team_win_points: '0',
  team_loss_points: '0',
  team_tie_points: '0',
  game_win_points: '0',
  series_win_points: '0',
  enable_peterson: false,
  peterson_points: '0',
  enable_handicap: false,
  calculation_method: '',
  base_average: '0',
  handicap_percentage: '0',
  games_for_average: '0',
  men_maximum: '0',
  ladies_maximum: '0',
  round_handicap: false,
  promote_handicap: false,
  award_perfect_game: false,
  perfect_game_round1_prize: '',
  perfect_game_round2_prize: '',
  perfect_game_share_winners: false,
  perfect_game_carry_forward: false,
  award_double_perfect: false,
  award_high_game: false,
  award_high_series: false,
  award_high_handicap: false,
  award_individual_high_series_handicap: false,
  award_team_high_game_handicap: false,
  award_team_series: false,
  award_weekly: false,
  weekly_individual_high_game_hcp_games: '0',
  weekly_individual_high_series_hcp_games: '0',
  weekly_team_high_game_hcp_games: '0',
  weekly_team_high_series_hcp_games: '0',
  award_final: false,
  final_champion_prize: '',
  final_second_place_prize: '',
  final_third_place_prize: '',
  final_fourth_place_prize: '',
  final_fifth_place_prize: '',
  final_sixth_place_prize: '',
  final_seventh_place_prize: '',
  final_eighth_place_prize: '',
  final_ninth_place_prize: '',
  final_10_to_20_prize: '',
  final_21_to_31_prize: '',
  final_team_high_series_hcp_prize: '',
  final_team_high_game_hcp_prize: '',
  final_individual_high_series_hcp_prize: '',
  final_individual_high_game_hcp_prize: '',
  award_minimum_games: '0',
  prize_list_deadline_weeks: '0',
  multiple_awards: false,
  high_series_priority: false,
  tie_handling: '',
  scotch_doubles: false,
  scotch_max_pairs: '',
  scotch_games: '',
  scotch_entry_fee: '',
  scotch_qualification: '',
  team_bakers: false,
  baker_bowlers: '',
  baker_games: '',
  baker_start_time: '',
  baker_entry_fee: '',
  baker_winning_basis: '',
  baker_change_bowler_each_game: false,
  baker_keep_remaining_order: false,
  baker_tie_handling: '',
  baker_champion_prize: '',
  baker_second_place_prize: '',
  baker_third_place_prize: '',
  baker_fourth_place_prize: '',
  baker_fifth_place_prize: '',
  baker_sixth_place_prize: '',
  baker_7_to_10_prize: '',
  baker_11_to_31_prize: '',
  jackpot: false,
  jackpot_contribution: '',
  jackpot_carry_forward: false,
  jackpot_carry_forward_amount: '',
  walkover_deduction: '0',
  walkover_rule: '',
  walkover_target_required: false,
  walkover_unmet_target_peterson_counts: false,
  walkover_team_peterson_only: false,
  forfeit_rule: '',
  blind_score: '0',
  no_joining_after_frame: false,
  review_handicap: false,
  public_holiday: false,
  blind_fees_forfeited: false,
  postponement_limit: '0',
  junior_postponement_limit: '0',
  postponement_notice_day: '',
  postponement_notice_time: '',
  postponement_notice_channel: '',
  postponement_notice_parties: '',
  post_bowl_cutoff_day: '',
  no_post_bowl_walkover_week: '0',
  no_postponements_week: '0',
  allow_pre_bowl_restricted_week: false,
  fasting_month_rule: false,
  dong_code: '',
  allow_pre_bowl: false,
  allow_post_bowl: false,
  block_post_bowl_final: false,
  team_high_series: false,
  team_above_average: false,
  individual_high_game: false,
  individual_high_series: false,
};

export const leagueSetupFieldHelp: Record<string, string> = {
  season_name: 'LEAGUE_SETUP.FIELD_HELP.SEASON_NAME',
  league_format: 'LEAGUE_SETUP.FIELD_HELP.LEAGUE_FORMAT',
  number_of_weeks: 'LEAGUE_SETUP.FIELD_HELP.NUMBER_OF_WEEKS',
  number_of_teams: 'LEAGUE_SETUP.FIELD_HELP.NUMBER_OF_TEAMS',
  number_of_blocks: 'LEAGUE_SETUP.FIELD_HELP.NUMBER_OF_BLOCKS',
  games_per_week: 'LEAGUE_SETUP.FIELD_HELP.GAMES_PER_WEEK',
  players_per_game: 'LEAGUE_SETUP.FIELD_HELP.PLAYERS_PER_GAME',
  total_lanes: 'LEAGUE_SETUP.FIELD_HELP.TOTAL_LANES',
  starting_lane: 'LEAGUE_SETUP.FIELD_HELP.STARTING_LANE',
  league_day: 'LEAGUE_SETUP.FIELD_HELP.LEAGUE_DAY',
  commencement_date: 'LEAGUE_SETUP.FIELD_HELP.COMMENCEMENT_DATE',
  end_date: 'LEAGUE_SETUP.FIELD_HELP.END_DATE',
  schedule_weeks: 'LEAGUE_SETUP.FIELD_HELP.SCHEDULE_WEEKS',
  practice_time: 'LEAGUE_SETUP.FIELD_HELP.PRACTICE_TIME',
  game_start_time: 'LEAGUE_SETUP.FIELD_HELP.GAME_START_TIME',
  late_cutoff: 'LEAGUE_SETUP.FIELD_HELP.LATE_CUTOFF',
  allow_pre_bowl: 'LEAGUE_SETUP.FIELD_HELP.ALLOW_PRE_BOWL',
  allow_post_bowl: 'LEAGUE_SETUP.FIELD_HELP.ALLOW_POST_BOWL',
  block_post_bowl_final: 'LEAGUE_SETUP.FIELD_HELP.BLOCK_POST_BOWL_FINAL',
  max_roster_size: 'LEAGUE_SETUP.FIELD_HELP.MAX_ROSTER_SIZE',
  graded_bowlers_min: 'LEAGUE_SETUP.FIELD_HELP.GRADED_BOWLERS_MIN',
  open_bowlers_max: 'LEAGUE_SETUP.FIELD_HELP.OPEN_BOWLERS_MAX',
  open_bowlers_per_week: 'LEAGUE_SETUP.FIELD_HELP.OPEN_BOWLERS_PER_WEEK',
  allow_open_bowlers: 'LEAGUE_SETUP.FIELD_HELP.ALLOW_OPEN_BOWLERS',
  open_average_threshold: 'LEAGUE_SETUP.FIELD_HELP.OPEN_AVERAGE_THRESHOLD',
  minimum_players_start: 'LEAGUE_SETUP.FIELD_HELP.MINIMUM_PLAYERS_START',
  minimum_games_qualify: 'LEAGUE_SETUP.FIELD_HELP.MINIMUM_GAMES_QUALIFY',
  minimum_series_by_deadline:
    'LEAGUE_SETUP.FIELD_HELP.MINIMUM_SERIES_BY_DEADLINE',
  eligibility_deadline_week:
    'LEAGUE_SETUP.FIELD_HELP.ELIGIBILITY_DEADLINE_WEEK',
  allow_national_elite: 'LEAGUE_SETUP.FIELD_HELP.ALLOW_NATIONAL_ELITE',
  allow_substitutes: 'LEAGUE_SETUP.FIELD_HELP.ALLOW_SUBSTITUTES',
  addition_round: 'LEAGUE_SETUP.FIELD_HELP.ADDITION_ROUND',
  new_player_handicap: 'LEAGUE_SETUP.FIELD_HELP.NEW_PLAYER_HANDICAP',
  team_win_points: 'LEAGUE_SETUP.FIELD_HELP.TEAM_WIN_POINTS',
  team_loss_points: 'LEAGUE_SETUP.FIELD_HELP.TEAM_LOSS_POINTS',
  team_tie_points: 'LEAGUE_SETUP.FIELD_HELP.TEAM_TIE_POINTS',
  team_above_average: 'LEAGUE_SETUP.FIELD_HELP.TEAM_ABOVE_AVERAGE',
  game_win_points: 'LEAGUE_SETUP.FIELD_HELP.GAME_WIN_POINTS',
  series_win_points: 'LEAGUE_SETUP.FIELD_HELP.SERIES_WIN_POINTS',
  team_high_series: 'LEAGUE_SETUP.FIELD_HELP.TEAM_HIGH_SERIES',
  individual_high_game: 'LEAGUE_SETUP.FIELD_HELP.INDIVIDUAL_HIGH_GAME',
  individual_high_series: 'LEAGUE_SETUP.FIELD_HELP.INDIVIDUAL_HIGH_SERIES',
  enable_peterson: 'LEAGUE_SETUP.FIELD_HELP.ENABLE_PETERSON',
  peterson_points: 'LEAGUE_SETUP.FIELD_HELP.PETERSON_POINTS',
  enable_handicap: 'LEAGUE_SETUP.FIELD_HELP.ENABLE_HANDICAP',
  calculation_method: 'LEAGUE_SETUP.FIELD_HELP.CALCULATION_METHOD',
  base_average: 'LEAGUE_SETUP.FIELD_HELP.BASE_AVERAGE',
  handicap_percentage: 'LEAGUE_SETUP.FIELD_HELP.HANDICAP_PERCENTAGE',
  games_for_average: 'LEAGUE_SETUP.FIELD_HELP.GAMES_FOR_AVERAGE',
  men_maximum: 'LEAGUE_SETUP.FIELD_HELP.MEN_MAXIMUM',
  ladies_maximum: 'LEAGUE_SETUP.FIELD_HELP.LADIES_MAXIMUM',
  round_handicap: 'LEAGUE_SETUP.FIELD_HELP.ROUND_HANDICAP',
  promote_handicap: 'LEAGUE_SETUP.FIELD_HELP.PROMOTE_HANDICAP',
  award_perfect_game: 'LEAGUE_SETUP.FIELD_HELP.AWARD_PERFECT_GAME',
  award_double_perfect: 'LEAGUE_SETUP.FIELD_HELP.AWARD_DOUBLE_PERFECT',
  perfect_game_round1_prize:
    'LEAGUE_SETUP.FIELD_HELP.PERFECT_GAME_ROUND1_PRIZE',
  perfect_game_round2_prize:
    'LEAGUE_SETUP.FIELD_HELP.PERFECT_GAME_ROUND2_PRIZE',
  perfect_game_share_winners:
    'LEAGUE_SETUP.FIELD_HELP.PERFECT_GAME_SHARE_WINNERS',
  perfect_game_carry_forward:
    'LEAGUE_SETUP.FIELD_HELP.PERFECT_GAME_CARRY_FORWARD',
  award_high_game: 'LEAGUE_SETUP.FIELD_HELP.AWARD_HIGH_GAME',
  award_high_series: 'LEAGUE_SETUP.FIELD_HELP.AWARD_HIGH_SERIES',
  award_high_handicap: 'LEAGUE_SETUP.FIELD_HELP.AWARD_HIGH_HANDICAP',
  award_individual_high_series_handicap:
    'LEAGUE_SETUP.FIELD_HELP.AWARD_INDIVIDUAL_HIGH_SERIES_HANDICAP',
  award_team_high_game_handicap:
    'LEAGUE_SETUP.FIELD_HELP.AWARD_TEAM_HIGH_GAME_HANDICAP',
  award_team_series: 'LEAGUE_SETUP.FIELD_HELP.AWARD_TEAM_SERIES',
  weekly_individual_high_game_hcp_games:
    'LEAGUE_SETUP.FIELD_HELP.WEEKLY_INDIVIDUAL_HIGH_GAME_HCP_GAMES',
  weekly_individual_high_series_hcp_games:
    'LEAGUE_SETUP.FIELD_HELP.WEEKLY_INDIVIDUAL_HIGH_SERIES_HCP_GAMES',
  weekly_team_high_game_hcp_games:
    'LEAGUE_SETUP.FIELD_HELP.WEEKLY_TEAM_HIGH_GAME_HCP_GAMES',
  weekly_team_high_series_hcp_games:
    'LEAGUE_SETUP.FIELD_HELP.WEEKLY_TEAM_HIGH_SERIES_HCP_GAMES',
  final_champion_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_CHAMPION_PRIZE',
  final_second_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_SECOND_PLACE_PRIZE',
  final_third_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_THIRD_PLACE_PRIZE',
  final_fourth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_FOURTH_PLACE_PRIZE',
  final_fifth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_FIFTH_PLACE_PRIZE',
  final_sixth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_SIXTH_PLACE_PRIZE',
  final_seventh_place_prize:
    'LEAGUE_SETUP.FIELD_HELP.FINAL_SEVENTH_PLACE_PRIZE',
  final_eighth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_EIGHTH_PLACE_PRIZE',
  final_ninth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_NINTH_PLACE_PRIZE',
  final_10_to_20_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_10_TO_20_PRIZE',
  final_21_to_31_prize: 'LEAGUE_SETUP.FIELD_HELP.FINAL_21_TO_31_PRIZE',
  final_team_high_series_hcp_prize:
    'LEAGUE_SETUP.FIELD_HELP.FINAL_TEAM_HIGH_SERIES_HCP_PRIZE',
  final_team_high_game_hcp_prize:
    'LEAGUE_SETUP.FIELD_HELP.FINAL_TEAM_HIGH_GAME_HCP_PRIZE',
  final_individual_high_series_hcp_prize:
    'LEAGUE_SETUP.FIELD_HELP.FINAL_INDIVIDUAL_HIGH_SERIES_HCP_PRIZE',
  final_individual_high_game_hcp_prize:
    'LEAGUE_SETUP.FIELD_HELP.FINAL_INDIVIDUAL_HIGH_GAME_HCP_PRIZE',
  award_weekly: 'LEAGUE_SETUP.FIELD_HELP.AWARD_WEEKLY',
  award_final: 'LEAGUE_SETUP.FIELD_HELP.AWARD_FINAL',
  award_minimum_games: 'LEAGUE_SETUP.FIELD_HELP.AWARD_MINIMUM_GAMES',
  prize_list_deadline_weeks:
    'LEAGUE_SETUP.FIELD_HELP.PRIZE_LIST_DEADLINE_WEEKS',
  high_series_priority: 'LEAGUE_SETUP.FIELD_HELP.HIGH_SERIES_PRIORITY',
  multiple_awards: 'LEAGUE_SETUP.FIELD_HELP.MULTIPLE_AWARDS',
  tie_handling: 'LEAGUE_SETUP.FIELD_HELP.TIE_HANDLING',
  scotch_doubles: 'LEAGUE_SETUP.FIELD_HELP.SCOTCH_DOUBLES',
  scotch_max_pairs: 'LEAGUE_SETUP.FIELD_HELP.SCOTCH_MAX_PAIRS',
  scotch_games: 'LEAGUE_SETUP.FIELD_HELP.SCOTCH_GAMES',
  scotch_entry_fee: 'LEAGUE_SETUP.FIELD_HELP.SCOTCH_ENTRY_FEE',
  scotch_qualification: 'LEAGUE_SETUP.FIELD_HELP.SCOTCH_QUALIFICATION',
  team_bakers: 'LEAGUE_SETUP.FIELD_HELP.TEAM_BAKERS',
  baker_bowlers: 'LEAGUE_SETUP.FIELD_HELP.BAKER_BOWLERS',
  baker_games: 'LEAGUE_SETUP.FIELD_HELP.BAKER_GAMES',
  baker_start_time: 'LEAGUE_SETUP.FIELD_HELP.BAKER_START_TIME',
  baker_entry_fee: 'LEAGUE_SETUP.FIELD_HELP.BAKER_ENTRY_FEE',
  baker_winning_basis: 'LEAGUE_SETUP.FIELD_HELP.BAKER_WINNING_BASIS',
  baker_change_bowler_each_game:
    'LEAGUE_SETUP.FIELD_HELP.BAKER_CHANGE_BOWLER_EACH_GAME',
  baker_keep_remaining_order:
    'LEAGUE_SETUP.FIELD_HELP.BAKER_KEEP_REMAINING_ORDER',
  baker_tie_handling: 'LEAGUE_SETUP.FIELD_HELP.BAKER_TIE_HANDLING',
  baker_champion_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_CHAMPION_PRIZE',
  baker_second_place_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_SECOND_PLACE_PRIZE',
  baker_third_place_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_THIRD_PLACE_PRIZE',
  baker_fourth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_FOURTH_PLACE_PRIZE',
  baker_fifth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_FIFTH_PLACE_PRIZE',
  baker_sixth_place_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_SIXTH_PLACE_PRIZE',
  baker_7_to_10_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_7_TO_10_PRIZE',
  baker_11_to_31_prize: 'LEAGUE_SETUP.FIELD_HELP.BAKER_11_TO_31_PRIZE',
  jackpot: 'LEAGUE_SETUP.FIELD_HELP.JACKPOT',
  jackpot_contribution: 'LEAGUE_SETUP.FIELD_HELP.JACKPOT_CONTRIBUTION',
  jackpot_carry_forward: 'LEAGUE_SETUP.FIELD_HELP.JACKPOT_CARRY_FORWARD',
  jackpot_carry_forward_amount:
    'LEAGUE_SETUP.FIELD_HELP.JACKPOT_CARRY_FORWARD_AMOUNT',
  walkover_deduction: 'LEAGUE_SETUP.FIELD_HELP.WALKOVER_DEDUCTION',
  walkover_rule: 'LEAGUE_SETUP.FIELD_HELP.WALKOVER_RULE',
  walkover_target_required: 'LEAGUE_SETUP.FIELD_HELP.WALKOVER_TARGET_REQUIRED',
  walkover_unmet_target_peterson_counts:
    'LEAGUE_SETUP.FIELD_HELP.WALKOVER_UNMET_TARGET_PETERSON_COUNTS',
  walkover_team_peterson_only:
    'LEAGUE_SETUP.FIELD_HELP.WALKOVER_TEAM_PETERSON_ONLY',
  forfeit_rule: 'LEAGUE_SETUP.FIELD_HELP.FORFEIT_RULE',
  blind_fees_forfeited: 'LEAGUE_SETUP.FIELD_HELP.BLIND_FEES_FORFEITED',
  blind_score: 'LEAGUE_SETUP.FIELD_HELP.BLIND_SCORE',
  no_joining_after_frame: 'LEAGUE_SETUP.FIELD_HELP.NO_JOINING_AFTER_FRAME',
  review_handicap: 'LEAGUE_SETUP.FIELD_HELP.REVIEW_HANDICAP',
  public_holiday: 'LEAGUE_SETUP.FIELD_HELP.PUBLIC_HOLIDAY',
  postponement_limit: 'LEAGUE_SETUP.FIELD_HELP.POSTPONEMENT_LIMIT',
  junior_postponement_limit:
    'LEAGUE_SETUP.FIELD_HELP.JUNIOR_POSTPONEMENT_LIMIT',
  postponement_notice_day: 'LEAGUE_SETUP.FIELD_HELP.POSTPONEMENT_NOTICE_DAY',
  postponement_notice_time: 'LEAGUE_SETUP.FIELD_HELP.POSTPONEMENT_NOTICE_TIME',
  postponement_notice_channel:
    'LEAGUE_SETUP.FIELD_HELP.POSTPONEMENT_NOTICE_CHANNEL',
  postponement_notice_parties:
    'LEAGUE_SETUP.FIELD_HELP.POSTPONEMENT_NOTICE_PARTIES',
  post_bowl_cutoff_day: 'LEAGUE_SETUP.FIELD_HELP.POST_BOWL_CUTOFF_DAY',
  no_post_bowl_walkover_week:
    'LEAGUE_SETUP.FIELD_HELP.NO_POST_BOWL_WALKOVER_WEEK',
  no_postponements_week: 'LEAGUE_SETUP.FIELD_HELP.NO_POSTPONEMENTS_WEEK',
  allow_pre_bowl_restricted_week:
    'LEAGUE_SETUP.FIELD_HELP.ALLOW_PRE_BOWL_RESTRICTED_WEEK',
  fasting_month_rule: 'LEAGUE_SETUP.FIELD_HELP.FASTING_MONTH_RULE',
  dong_code: 'LEAGUE_SETUP.FIELD_HELP.DONG_CODE',
};

export const leagueSetupFields: BlockSetupDialogField[] = [
  {
    key: 'season_name',
    label: 'LEAGUE_SETUP.FIELD_LABELS.SEASON_NAME',
    required: true,
  },
  {
    key: 'league_format',
    label: 'LEAGUE_SETUP.FIELD_LABELS.LEAGUE_FORMAT',
    type: 'select',
    options: [
      'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.HEAD_TO_HEAD',
      'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.BAKER',
      'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.INDIVIDUAL',
    ],
  },
  {
    key: 'number_of_blocks',
    label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_BLOCKS',
    type: 'number',
    required: true,
  },
  {
    key: 'number_of_teams',
    label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_TEAMS',
    type: 'number',
    required: true,
    hint: 'LEAGUE_SETUP.FIELD_HINTS.NUMBER_OF_TEAMS',
  },
  {
    key: 'number_of_weeks',
    label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_WEEKS',
    type: 'number',
    required: true,
    hint: 'LEAGUE_SETUP.FIELD_HINTS.NUMBER_OF_WEEKS',
  },
  {
    key: 'games_per_week',
    label: 'LEAGUE_SETUP.FIELD_LABELS.GAMES_PER_WEEK',
    type: 'number',
    required: true,
  },
  {
    key: 'players_per_game',
    label: 'LEAGUE_SETUP.FIELD_LABELS.PLAYERS_PER_GAME',
    type: 'number',
    required: true,
  },
  {
    key: 'total_lanes',
    label: 'LEAGUE_SETUP.FIELD_LABELS.TOTAL_LANES',
    type: 'number',
    required: true,
  },
  {
    key: 'starting_lane',
    label: 'LEAGUE_SETUP.FIELD_LABELS.STARTING_LANE',
    type: 'number',
    required: true,
    hint: 'LEAGUE_SETUP.FIELD_HINTS.STARTING_LANE',
  },
];

export const leagueSetupGroups: BlockSetupDialogGroup[][] = [
  // Step 1: League Structure
  [
    {
      title: 'LEAGUE_SETUP.GROUPS.LEAGUE_INFORMATION',
      fields: [
        {
          key: 'season_name',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SEASON_NAME',
          placeholder: 'LEAGUE_SETUP.FIELD_PLACEHOLDERS.SEASON_NAME',
          required: true,
        },
        {
          key: 'league_format',
          label: 'LEAGUE_SETUP.FIELD_LABELS.LEAGUE_FORMAT',
          type: 'select',
          options: [
            'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.HEAD_TO_HEAD',
            'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.BAKER',
            'LEAGUE_SETUP.FIELD_OPTIONS.LEAGUE_FORMAT.INDIVIDUAL',
          ],
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.GROUPS.COMPETITION_SETUP',
      fields: [
        {
          key: 'number_of_weeks',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_WEEKS',
          type: 'number',
          required: true,
        },
        {
          key: 'number_of_teams',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_TEAMS',
          type: 'number',
          required: true,
          hint: 'LEAGUE_SETUP.FIELD_HINTS.NUMBER_OF_TEAMS',
        },
        {
          key: 'number_of_blocks',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NUMBER_OF_BLOCKS',
          type: 'number',
          required: true,
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.GROUPS.MATCH_BOWLING_SETUP',
      fields: [
        {
          key: 'games_per_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.GAMES_PER_WEEK',
          type: 'number',
          required: true,
        },
        {
          key: 'players_per_game',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PLAYERS_PER_GAME',
          type: 'number',
          required: true,
        },
        {
          key: 'total_lanes',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TOTAL_LANES',
          type: 'number',
          required: true,
        },
        {
          key: 'starting_lane',
          label: 'LEAGUE_SETUP.FIELD_LABELS.STARTING_LANE',
          type: 'number',
          required: true,
          hint: 'LEAGUE_SETUP.FIELD_HINTS.STARTING_LANE',
        },
      ],
    },
  ],

  // Step 2: Schedule & Timing
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.SCHEDULE_TIMING.TITLE',
      fields: [
        {
          key: 'league_day',
          label: 'LEAGUE_SETUP.FIELD_LABELS.LEAGUE_DAY',
          placeholder: 'LEAGUE_SETUP.FIELD_PLACEHOLDERS.LEAGUE_DAY',
          required: true,
        },
        {
          key: 'commencement_date',
          label: 'LEAGUE_SETUP.FIELD_LABELS.COMMENCEMENT_DATE',
          type: 'date',
          required: true,
        },
        {
          key: 'end_date',
          label: 'LEAGUE_SETUP.FIELD_LABELS.END_DATE',
          type: 'date',
          hint: 'LEAGUE_SETUP.FIELD_HINTS.END_DATE',
        },
        {
          key: 'schedule_weeks',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCHEDULE_WEEKS',
          type: 'number',
          hint: 'LEAGUE_SETUP.FIELD_HINTS.SCHEDULE_WEEKS',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.GROUPS.MATCH_BOWLING_SETUP',
      fields: [
        {
          key: 'practice_time',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PRACTICE_TIME',
          type: 'time',
          required: true,
        },
        {
          key: 'game_start_time',
          label: 'LEAGUE_SETUP.FIELD_LABELS.GAME_START_TIME',
          type: 'time',
          required: true,
        },
        {
          key: 'late_cutoff',
          label: 'LEAGUE_SETUP.FIELD_LABELS.LATE_CUTOFF',
          type: 'time',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.GROUPS.BOWLING_OPTIONS',
      fields: [
        {
          key: 'allow_pre_bowl',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_PRE_BOWL',
          type: 'toggle',
        },
        {
          key: 'allow_post_bowl',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_POST_BOWL',
          type: 'toggle',
        },
        {
          key: 'block_post_bowl_final',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BLOCK_POST_BOWL_FINAL',
          type: 'toggle',
        },
      ],
    },
  ],

  // Step 3: Roster & Eligibility
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.ROSTER_ELIGIBILITY.TITLE',
      fields: [
        {
          key: 'max_roster_size',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MAX_ROSTER_SIZE',
          type: 'number',
          required: true,
        },
        {
          key: 'graded_bowlers_min',
          label: 'LEAGUE_SETUP.FIELD_LABELS.GRADED_BOWLERS_MIN',
          type: 'number',
        },
        {
          key: 'minimum_players_start',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MINIMUM_PLAYERS_START',
          type: 'number',
          required: true,
        },
        {
          key: 'minimum_games_qualify',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MINIMUM_GAMES_QUALIFY',
          type: 'number',
          required: true,
        },
        {
          key: 'minimum_series_by_deadline',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MINIMUM_SERIES_BY_DEADLINE',
          type: 'number',
        },
        {
          key: 'eligibility_deadline_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ELIGIBILITY_DEADLINE_WEEK',
          type: 'number',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.ROSTER_ELIGIBILITY.TITLE',
      fields: [
        {
          key: 'allow_open_bowlers',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_OPEN_BOWLERS',
          type: 'toggle',
        },
        {
          key: 'open_bowlers_max',
          label: 'LEAGUE_SETUP.FIELD_LABELS.OPEN_BOWLERS_MAX',
          type: 'number',
        },
        {
          key: 'open_bowlers_per_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.OPEN_BOWLERS_PER_WEEK',
          type: 'number',
        },
        {
          key: 'open_average_threshold',
          label: 'LEAGUE_SETUP.FIELD_LABELS.OPEN_AVERAGE_THRESHOLD',
          type: 'number',
        },
        {
          key: 'allow_national_elite',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_NATIONAL_ELITE',
          type: 'toggle',
        },
        {
          key: 'allow_substitutes',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_SUBSTITUTES',
          type: 'toggle',
        },
        {
          key: 'addition_round',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ADDITION_ROUND',
          type: 'toggle',
        },
        {
          key: 'new_player_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NEW_PLAYER_HANDICAP',
          type: 'number',
        },
      ],
    },
  ],

  // Step 4: Scoring & Points
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.SCORING_POINTS.TITLE',
      fields: [
        {
          key: 'team_win_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_WIN_POINTS',
          type: 'number',
        },
        {
          key: 'team_loss_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_LOSS_POINTS',
          type: 'number',
        },
        {
          key: 'team_tie_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_TIE_POINTS',
          type: 'number',
        },
        {
          key: 'team_above_average',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_ABOVE_AVERAGE',
          type: 'toggle',
        },
        {
          key: 'game_win_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.GAME_WIN_POINTS',
          type: 'number',
        },
        {
          key: 'series_win_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SERIES_WIN_POINTS',
          type: 'number',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.SCORING_POINTS.TITLE',
      fields: [
        {
          key: 'team_high_series',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_HIGH_SERIES',
          type: 'toggle',
        },
        {
          key: 'individual_high_game',
          label: 'LEAGUE_SETUP.FIELD_LABELS.INDIVIDUAL_HIGH_GAME',
          type: 'toggle',
        },
        {
          key: 'individual_high_series',
          label: 'LEAGUE_SETUP.FIELD_LABELS.INDIVIDUAL_HIGH_SERIES',
          type: 'toggle',
        },
        {
          key: 'enable_peterson',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ENABLE_PETERSON',
          type: 'toggle',
        },
        {
          key: 'peterson_points',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PETERSON_POINTS',
          type: 'number',
        },
      ],
    },
  ],

  // Step 5: Handicap
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.HANDICAP.TITLE',
      fields: [
        {
          key: 'enable_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ENABLE_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'calculation_method',
          label: 'LEAGUE_SETUP.FIELD_LABELS.CALCULATION_METHOD',
          placeholder: 'LEAGUE_SETUP.PLACEHOLDERS.SELECT_CALCULATION_METHOD',
          required: true,
        },
        {
          key: 'base_average',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BASE_AVERAGE',
          type: 'number',
          required: true,
        },
        {
          key: 'handicap_percentage',
          label: 'LEAGUE_SETUP.FIELD_LABELS.HANDICAP_PERCENTAGE',
          type: 'number',
          required: true,
        },
        {
          key: 'games_for_average',
          label: 'LEAGUE_SETUP.FIELD_LABELS.GAMES_FOR_AVERAGE',
          type: 'number',
          required: true,
        },
        {
          key: 'men_maximum',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MEN_MAXIMUM',
          type: 'number',
        },
        {
          key: 'ladies_maximum',
          label: 'LEAGUE_SETUP.FIELD_LABELS.LADIES_MAXIMUM',
          type: 'number',
        },
        {
          key: 'round_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ROUND_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'promote_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PROMOTE_HANDICAP',
          type: 'toggle',
        },
      ],
    },
  ],

  // Step 6: Awards & Prizes
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.AWARDS_PRIZES.TITLE',
      fields: [
        {
          key: 'award_perfect_game',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_PERFECT_GAME',
          type: 'toggle',
        },
        {
          key: 'perfect_game_round1_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PERFECT_GAME_ROUND1_PRIZE',
          type: 'number',
        },
        {
          key: 'perfect_game_round2_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PERFECT_GAME_ROUND2_PRIZE',
          type: 'number',
        },
        {
          key: 'perfect_game_share_winners',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PERFECT_GAME_SHARE_WINNERS',
          type: 'toggle',
        },
        {
          key: 'perfect_game_carry_forward',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PERFECT_GAME_CARRY_FORWARD',
          type: 'toggle',
        },
        {
          key: 'award_double_perfect',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_DOUBLE_PERFECT',
          type: 'toggle',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.AWARDS_PRIZES.TITLE',
      fields: [
        {
          key: 'award_high_game',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_HIGH_GAME',
          type: 'toggle',
        },
        {
          key: 'award_high_series',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_HIGH_SERIES',
          type: 'toggle',
        },
        {
          key: 'award_high_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_HIGH_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'award_individual_high_series_handicap',
          label:
            'LEAGUE_SETUP.FIELD_LABELS.AWARD_INDIVIDUAL_HIGH_SERIES_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'award_team_high_game_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_TEAM_HIGH_GAME_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'award_team_series',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_TEAM_SERIES',
          type: 'toggle',
        },
        {
          key: 'award_weekly',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_WEEKLY',
          type: 'toggle',
        },
        {
          key: 'weekly_individual_high_game_hcp_games',
          label:
            'LEAGUE_SETUP.FIELD_LABELS.WEEKLY_INDIVIDUAL_HIGH_GAME_HCP_GAMES',
          type: 'number',
        },
        {
          key: 'weekly_individual_high_series_hcp_games',
          label:
            'LEAGUE_SETUP.FIELD_LABELS.WEEKLY_INDIVIDUAL_HIGH_SERIES_HCP_GAMES',
          type: 'number',
        },
        {
          key: 'weekly_team_high_game_hcp_games',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WEEKLY_TEAM_HIGH_GAME_HCP_GAMES',
          type: 'number',
        },
        {
          key: 'weekly_team_high_series_hcp_games',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WEEKLY_TEAM_HIGH_SERIES_HCP_GAMES',
          type: 'number',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.AWARDS_PRIZES.TITLE',
      fields: [
        {
          key: 'award_final',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_FINAL',
          type: 'toggle',
        },
        {
          key: 'final_champion_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_CHAMPION_PRIZE',
          type: 'number',
        },
        {
          key: 'final_second_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_SECOND_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_third_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_THIRD_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_fourth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_FOURTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_fifth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_FIFTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_sixth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_SIXTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_seventh_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_SEVENTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_eighth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_EIGHTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_ninth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_NINTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'final_10_to_20_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_10_TO_20_PRIZE',
          type: 'number',
        },
        {
          key: 'final_21_to_31_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FINAL_21_TO_31_PRIZE',
          type: 'number',
        },
        {
          key: 'award_minimum_games',
          label: 'LEAGUE_SETUP.FIELD_LABELS.AWARD_MINIMUM_GAMES',
          type: 'number',
        },
        {
          key: 'prize_list_deadline_weeks',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PRIZE_LIST_DEADLINE_WEEKS',
          type: 'number',
        },
        {
          key: 'multiple_awards',
          label: 'LEAGUE_SETUP.FIELD_LABELS.MULTIPLE_AWARDS',
          type: 'toggle',
        },
        {
          key: 'high_series_priority',
          label: 'LEAGUE_SETUP.FIELD_LABELS.HIGH_SERIES_PRIORITY',
          type: 'toggle',
        },
        {
          key: 'tie_handling',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TIE_HANDLING',
          placeholder: 'LEAGUE_SETUP.PLACEHOLDERS.SELECT_TIE_HANDLING',
        },
      ],
    },
  ],

  // Step 7: Special Events
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.SPECIAL_EVENTS.TITLE',
      fields: [
        {
          key: 'scotch_doubles',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCOTCH_DOUBLES',
          type: 'toggle',
        },
        {
          key: 'scotch_max_pairs',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCOTCH_MAX_PAIRS',
          type: 'number',
        },
        {
          key: 'scotch_games',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCOTCH_GAMES',
          type: 'number',
        },
        {
          key: 'scotch_entry_fee',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCOTCH_ENTRY_FEE',
          type: 'number',
        },
        {
          key: 'scotch_qualification',
          label: 'LEAGUE_SETUP.FIELD_LABELS.SCOTCH_QUALIFICATION',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.SPECIAL_EVENTS.TITLE',
      fields: [
        {
          key: 'team_bakers',
          label: 'LEAGUE_SETUP.FIELD_LABELS.TEAM_BAKERS',
          type: 'toggle',
        },
        {
          key: 'baker_bowlers',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_BOWLERS',
          type: 'number',
        },
        {
          key: 'baker_games',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_GAMES',
          type: 'number',
        },
        {
          key: 'baker_start_time',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_START_TIME',
          type: 'time',
        },
        {
          key: 'baker_entry_fee',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_ENTRY_FEE',
          type: 'number',
        },
        {
          key: 'baker_winning_basis',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_WINNING_BASIS',
        },
        {
          key: 'baker_change_bowler_each_game',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_CHANGE_BOWLER_EACH_GAME',
          type: 'toggle',
        },
        {
          key: 'baker_keep_remaining_order',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_KEEP_REMAINING_ORDER',
          type: 'toggle',
        },
        {
          key: 'baker_tie_handling',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_TIE_HANDLING',
        },
        {
          key: 'baker_champion_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_CHAMPION_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_second_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_SECOND_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_third_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_THIRD_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_fourth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_FOURTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_fifth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_FIFTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_sixth_place_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_SIXTH_PLACE_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_7_to_10_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_7_TO_10_PRIZE',
          type: 'number',
        },
        {
          key: 'baker_11_to_31_prize',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BAKER_11_TO_31_PRIZE',
          type: 'number',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.SPECIAL_EVENTS.TITLE',
      fields: [
        {
          key: 'jackpot',
          label: 'LEAGUE_SETUP.FIELD_LABELS.JACKPOT',
          type: 'toggle',
        },
        {
          key: 'jackpot_contribution',
          label: 'LEAGUE_SETUP.FIELD_LABELS.JACKPOT_CONTRIBUTION',
          type: 'number',
        },
        {
          key: 'jackpot_carry_forward',
          label: 'LEAGUE_SETUP.FIELD_LABELS.JACKPOT_CARRY_FORWARD',
          type: 'toggle',
        },
        {
          key: 'jackpot_carry_forward_amount',
          label: 'LEAGUE_SETUP.FIELD_LABELS.JACKPOT_CARRY_FORWARD_AMOUNT',
          type: 'number',
        },
      ],
    },
  ],

  // Step 8: Rules & Operations
  [
    {
      title: 'LEAGUE_SETUP.SECTIONS.RULES_OPERATIONS.TITLE',
      fields: [
        {
          key: 'walkover_deduction',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WALKOVER_DEDUCTION',
          type: 'number',
        },
        {
          key: 'walkover_rule',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WALKOVER_RULE',
          placeholder: 'LEAGUE_SETUP.PLACEHOLDERS.SELECT_WALKOVER_RULE',
        },
        {
          key: 'walkover_target_required',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WALKOVER_TARGET_REQUIRED',
          type: 'toggle',
        },
        {
          key: 'walkover_unmet_target_peterson_counts',
          label:
            'LEAGUE_SETUP.FIELD_LABELS.WALKOVER_UNMET_TARGET_PETERSON_COUNTS',
          type: 'toggle',
        },
        {
          key: 'walkover_team_peterson_only',
          label: 'LEAGUE_SETUP.FIELD_LABELS.WALKOVER_TEAM_PETERSON_ONLY',
          type: 'toggle',
        },
        {
          key: 'forfeit_rule',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FORFEIT_RULE',
          placeholder: 'LEAGUE_SETUP.PLACEHOLDERS.SELECT_FORFEIT_RULE',
        },
        {
          key: 'blind_score',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BLIND_SCORE',
          type: 'number',
        },
        {
          key: 'blind_fees_forfeited',
          label: 'LEAGUE_SETUP.FIELD_LABELS.BLIND_FEES_FORFEITED',
          type: 'toggle',
        },
        {
          key: 'no_joining_after_frame',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NO_JOINING_AFTER_FRAME',
          type: 'toggle',
        },
        {
          key: 'review_handicap',
          label: 'LEAGUE_SETUP.FIELD_LABELS.REVIEW_HANDICAP',
          type: 'toggle',
        },
        {
          key: 'public_holiday',
          label: 'LEAGUE_SETUP.FIELD_LABELS.PUBLIC_HOLIDAY',
          type: 'toggle',
        },
      ],
    },
    {
      title: 'LEAGUE_SETUP.SECTIONS.RULES_OPERATIONS.TITLE',
      fields: [
        {
          key: 'postponement_limit',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POSTPONEMENT_LIMIT',
          type: 'number',
        },
        {
          key: 'junior_postponement_limit',
          label: 'LEAGUE_SETUP.FIELD_LABELS.JUNIOR_POSTPONEMENT_LIMIT',
          type: 'number',
        },
        {
          key: 'postponement_notice_day',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POSTPONEMENT_NOTICE_DAY',
        },
        {
          key: 'postponement_notice_time',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POSTPONEMENT_NOTICE_TIME',
          type: 'time',
        },
        {
          key: 'postponement_notice_channel',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POSTPONEMENT_NOTICE_CHANNEL',
        },
        {
          key: 'postponement_notice_parties',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POSTPONEMENT_NOTICE_PARTIES',
        },
        {
          key: 'post_bowl_cutoff_day',
          label: 'LEAGUE_SETUP.FIELD_LABELS.POST_BOWL_CUTOFF_DAY',
        },
        {
          key: 'no_post_bowl_walkover_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NO_POST_BOWL_WALKOVER_WEEK',
          type: 'number',
        },
        {
          key: 'no_postponements_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.NO_POSTPONEMENTS_WEEK',
          type: 'number',
        },
        {
          key: 'allow_pre_bowl_restricted_week',
          label: 'LEAGUE_SETUP.FIELD_LABELS.ALLOW_PRE_BOWL_RESTRICTED_WEEK',
          type: 'toggle',
        },
        {
          key: 'fasting_month_rule',
          label: 'LEAGUE_SETUP.FIELD_LABELS.FASTING_MONTH_RULE',
          type: 'toggle',
        },
        {
          key: 'dong_code',
          label: 'LEAGUE_SETUP.FIELD_LABELS.DONG_CODE',
        },
      ],
    },
  ],
];

export const leagueSetupSections = [
  {
    title: 'LEAGUE_SETUP.SECTIONS.STRUCTURE.TITLE',
    icon: Layers,
    description: 'LEAGUE_SETUP.SECTIONS.STRUCTURE.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.SCHEDULE_TIMING.TITLE',
    icon: CalendarDays,
    description: 'LEAGUE_SETUP.SECTIONS.SCHEDULE_TIMING.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.ROSTER_ELIGIBILITY.TITLE',
    icon: Users,
    description: 'LEAGUE_SETUP.SECTIONS.ROSTER_ELIGIBILITY.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.SCORING_POINTS.TITLE',
    icon: Trophy,
    description: 'LEAGUE_SETUP.SECTIONS.SCORING_POINTS.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.HANDICAP.TITLE',
    icon: Medal,
    description: 'LEAGUE_SETUP.SECTIONS.HANDICAP.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.AWARDS_PRIZES.TITLE',
    icon: Gift,
    description: 'LEAGUE_SETUP.SECTIONS.AWARDS_PRIZES.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.SPECIAL_EVENTS.TITLE',
    icon: Sparkles,
    description: 'LEAGUE_SETUP.SECTIONS.SPECIAL_EVENTS.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.RULES_OPERATIONS.TITLE',
    icon: Settings2,
    description: 'LEAGUE_SETUP.SECTIONS.RULES_OPERATIONS.DESCRIPTION',
  },
  {
    title: 'LEAGUE_SETUP.SECTIONS.REVIEW_ACTIVATE.TITLE',
    icon: ShieldCheck,
    description: 'LEAGUE_SETUP.SECTIONS.REVIEW_ACTIVATE.DESCRIPTION',
  },
];

export const handicapSettingFields = [
  'calculation_method',
  'base_average',
  'handicap_percentage',
  'games_for_average',
  'men_maximum',
  'ladies_maximum',
  'round_handicap',
  'promote_handicap',
];

export const perfectGamePrizeFields = [
  'perfect_game_round1_prize',
  'perfect_game_round2_prize',
  'perfect_game_share_winners',
  'perfect_game_carry_forward',
];

export const weeklyPrizeFields = [
  'weekly_individual_high_game_hcp_games',
  'weekly_individual_high_series_hcp_games',
  'weekly_team_high_game_hcp_games',
  'weekly_team_high_series_hcp_games',
];

export const finalPrizeFields = [
  'final_champion_prize',
  'final_second_place_prize',
  'final_third_place_prize',
  'final_fourth_place_prize',
  'final_fifth_place_prize',
  'final_sixth_place_prize',
  'final_seventh_place_prize',
  'final_eighth_place_prize',
  'final_ninth_place_prize',
  'final_10_to_20_prize',
  'final_21_to_31_prize',
];

export const bakerEventFields = [
  'baker_bowlers',
  'baker_games',
  'baker_start_time',
  'baker_entry_fee',
  'baker_winning_basis',
  'baker_change_bowler_each_game',
  'baker_keep_remaining_order',
  'baker_tie_handling',
  'baker_champion_prize',
  'baker_second_place_prize',
  'baker_third_place_prize',
  'baker_fourth_place_prize',
  'baker_fifth_place_prize',
  'baker_sixth_place_prize',
  'baker_7_to_10_prize',
  'baker_11_to_31_prize',
];

export const jackpotEventFields = [
  'jackpot_contribution',
  'jackpot_carry_forward',
  'jackpot_carry_forward_amount',
];

export const scotchEventFields = [
  'scotch_max_pairs',
  'scotch_games',
  'scotch_entry_fee',
  'scotch_qualification',
];

export const finalHandicapAwardDependency: Record<string, string> = {
  final_team_high_series_hcp_prize: 'award_team_series',
  final_team_high_game_hcp_prize: 'award_team_high_game_handicap',
  final_individual_high_series_hcp_prize:
    'award_individual_high_series_handicap',
  final_individual_high_game_hcp_prize: 'award_high_handicap',
};
