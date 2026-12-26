import { table } from '../constants/db';
import { HandicapSetting } from '../interfaces';
import { getHelper } from '../supabase/supabaseHelper';

/** Loads a Handicap rule belonging to the specified league. */
export const loadRule = async (
  id: string | number,
  leagueId: string | number,
): Promise<HandicapSetting | null> => {
  const { data, error } = await getHelper(
    table.handicapSettings,
    'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
  )
    .eq('id', id)
    .eq('league_id', leagueId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to verify the current rule: ${error.message}`);
  }

  return (data ?? null) as HandicapSetting | null;
};
