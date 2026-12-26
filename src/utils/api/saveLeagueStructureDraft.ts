import { table } from '../constants/db';
import { updateHelper } from '../supabase/supabaseHelper';

/** Saves the current setup wizard draft without activating the league. */
export const saveLeagueStructureDraft = async (
  leagueId: string | number,
  values: {
    season_name: string;
    league_format: string;
    number_of_weeks: number;
    number_of_teams: number;
    number_of_blocks: number;
    games_per_week: number;
    players_per_game: number;
    starting_lane: number;
    total_lanes: number;
  },
  setupConfig: Record<string, unknown>,
): Promise<string> => {
  const updatedAt = new Date().toISOString();

  const { data, error } = await updateHelper(table.leagues, {
    ...values,
    setup_config: setupConfig,
    updated_at: updatedAt,
  })
    .eq('id', leagueId)
    .select('id')
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('LEAGUE_SETUP.ERROR.STRUCTURE_NOT_UPDATED');
  }

  return updatedAt;
};
