import { table } from '../constants/db';
import { deleteHelper } from '../supabase/supabaseHelper';

/* Deletes a single handicap setting from a league. */
export const deleteHandicapSetting = async (
  id: string | number,
  leagueId: string | number,
): Promise<boolean> => {
  try {
    const { data, error } = await deleteHelper(table.handicapSettings)
      .eq('id', id)
      .eq('league_id', leagueId)
      .select('id');

    if (error) {
      throw new Error(`Unable to delete handicap: ${error.message}`);
    }

    return (data?.length ?? 0) > 0;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unable to delete handicap.');
  }
};
