import { toast } from 'sonner';
import { supabase } from '../supabase/supabaseClient';
import { errorToastStyle } from '../constants/toast-styles';
import { catchError } from '../functions/toasts';

/* Deletes a league and all associated data from related tables. */
export const deleteLeagueWithData = async (
  leagueId: string | number,
): Promise<boolean | null> => {
  try {
    const { data, error } = await supabase.rpc('delete_league_atomic', {
      p_league_id: Number(leagueId),
    });

    if (error) {
      toast.error('Error deleting league: ' + error.message, errorToastStyle);
      return false;
    }

    if (data !== true) {
      toast.error('League was not deleted.', errorToastStyle);
      return false;
    }

    return true;
  } catch (err) {
    catchError('Error deleting league: ', err);
    return null;
  }
};
