import { t } from '../translation';
import { LeagueSummary } from '../interfaces';
import { supabase } from '../supabase/supabaseClient';

/* Fetches league summaries for the current user. */
export const getMyLeagueSummaries = async (): Promise<LeagueSummary[]> => {
  const { data, error } = await supabase.rpc('get_my_league_summaries');

  if (error) {
    throw new Error(
      `${t('COMMON.ERROR.FETCH_LEAGUE_SUMMARIES')}: ${error.message}`,
    );
  }

  return (data ?? []) as LeagueSummary[];
};
