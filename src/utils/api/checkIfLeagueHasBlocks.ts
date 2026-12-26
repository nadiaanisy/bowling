import { t } from '../translation';
import { table } from '../constants/db';
import { getHelper } from '../supabase/supabaseHelper';

/* Checks whether a league has any blocks. */
export const checkIfLeagueHasBlocks = async (
  leagueId: string | number,
): Promise<boolean> => {
  const { data, error } = await getHelper(table.blocks, 'id')
    .eq('league_id', leagueId)
    .limit(1);

  if (error) {
    throw new Error(
      `${t('COMMON.ERROR.CHECK_LEAGUE_BLOCKS')}: ${error.message}`,
    );
  }

  return (data?.length ?? 0) > 0;
};
