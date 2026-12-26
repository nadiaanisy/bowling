export interface menu {
  id: string;
  label: string;
  icon: any;
}

export interface User {
  id: string | number;
  user_name?: string;
}

export interface NewUser {
  id: string | number;
  user_name: string;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface DashboardData {
  total_blocks: number;
  total_teams: number;
  total_players: number;
  blocks: Record<string, DashboardBlockStats>;
  average_matches_per_week: number;
  completion_percentage: number;
  completed_matches: number;
  scheduled_matches: number;
  upcoming_matches: DashboardUpcomingMatch[];
}

export interface DashboardUpcomingMatch {
  match_id: number;
  block_number: number;
  week_number: number;
  lane: string;
  team1_name: string;
  team2_name: string;
}

export interface DashboardBlockStats {
  completed: number;
  pending: number;
  total: number;
}

export interface League {
  id: string | number;
  name: string;
  user_id: string | number;
  season_name?: string | null;
  league_format?: string;
  number_of_weeks?: number;
  number_of_teams?: number;
  number_of_blocks?: number;
  games_per_week?: string | number;
  players_per_game?: string | number;
  starting_lane?: string | number;
  total_lanes?: string | number;
  created_at?: string;
  updated_at?: string;
  setup_completed?: boolean;
  setup_completed_at?: string | null;
  is_active?: boolean;
  setup_config?: Record<string, unknown> | null;
}

export interface LeagueSummary {
  league_id: number;
  has_blocks: boolean;
  team_count: number;
}
