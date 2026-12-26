import { table } from '../constants/db';
import { deleteHelper } from '../supabase/supabaseHelper';

/* Deletes multiple handicap settings from a league in bulk. */
export const deleteHandicapSettings = async (
  ids: Array<string | number>,
  leagueId: string | number,
): Promise<number> => {
  if (ids.length === 0) {
    return 0;
  }

  try {
    const { data, error } = await deleteHelper(table.handicapSettings)
      .in('id', ids)
      .eq('league_id', leagueId)
      .select('id');

    if (error) {
      throw new Error(`Unable to delete handicap rules: ${error.message}`);
    }

    return data?.length ?? 0;
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Unable to delete handicap rules.');
  }
};
