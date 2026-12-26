import { toast } from 'sonner';
import { catchError } from '../toasts';
import { League } from '../../interfaces';
import { table } from '../../constants/db';
import { errorToastStyle } from '../../constants/toast-styles';
import { updateHelper } from '../../supabase/supabaseHelper';

/* Updates a league name for the specified owner. */
export const updateLeagueName = async (
  leagueId: string | number,
  userId: string | number,
  name: string,
  t: (key: string) => string,
): Promise<League | null> => {
  const trimmedName = name.trim();

  if (!trimmedName) {
    toast.error(t('COMMON.ERROR.LEAGUE_NAME_REQUIRED'), errorToastStyle);
    return null;
  }

  try {
    const { data, error } = await updateHelper(table.leagues, {
      name: trimmedName,
      updated_at: new Date().toISOString(),
    })
      .eq('id', leagueId)
      .eq('user_id', userId)
      .select('id, name, user_id, created_at, updated_at')
      .single();

    if (error) {
      throw error;
    }

    return data as unknown as League;
  } catch (err) {
    catchError(t('COMMON.ERROR.UPDATE_LEAGUE'), err, t);
    return null;
  }
};
