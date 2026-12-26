import { supabase } from '../supabase/supabaseClient';

/* Deletes a league and all associated data from related tables. */
export const deleteLeagueWithData = async (
  leagueId: string | number,
): Promise<boolean> => {
  const { data, error } = await supabase.rpc('delete_league_atomic', {
    p_league_id: Number(leagueId),
  });

  if (error) {
    throw error;
  }

  if (data !== true) {
    throw new Error('COMMON.ERROR.LEAGUE_DELETE_NOT_CONFIRMED');
  }

  return true;
};
