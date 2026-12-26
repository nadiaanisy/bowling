import { table } from '../constants/db';
import { updateHelper } from '../supabase/supabaseHelper';

/** Saves the core league structure fields configured in League Setup. */
export const updateLeagueStructure = async (
  leagueId: string | number,
  values: {
    season_name: string;
    league_format: string;
    number_of_weeks: number;
    number_of_teams: number;
    number_of_blocks: number;
  },
): Promise<string> => {
  const updatedAt = new Date().toISOString();

  const { error } = await updateHelper(table.leagues, {
    ...values,
    updated_at: updatedAt,
    setup_completed: true,
    setup_completed_at: updatedAt,
    is_active: true,
  }).eq('id', leagueId);

  if (error) {
    throw error;
  }

  return updatedAt;
};
