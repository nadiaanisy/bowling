import { toast } from 'sonner';
import { table } from '../constants/db';
import { updateHelper } from '../supabase/supabaseHelper';
import { errorToastStyle } from '../constants/toast-styles';
import { catchError } from '../functions/toasts';

/** Saves a non-structure setup step as a partial draft on the league row. */
export const saveLeagueSetupProgress = async (
  leagueId: string | number,
  setupConfig: Record<string, unknown>,
): Promise<string> => {
  const updatedAt = new Date().toISOString();

  const { error } = await updateHelper(table.leagues, {
    setup_config: setupConfig,
    updated_at: updatedAt,
  }).eq('id', leagueId);

  if (error) {
    throw error;
  }

  return updatedAt;
};
