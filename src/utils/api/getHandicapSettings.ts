import { table } from '../constants/db';
import { HandicapSetting } from '../interfaces';
import { getHelper } from '../supabase/supabaseHelper';

/* Fetches handicap settings for a league, sorted by average in ascending order. */
export const getHandicapSettings = async (
  leagueId: string | number,
): Promise<HandicapSetting[]> => {
  try {
    const { data, error } = await getHelper(
      table.handicapSettings,
      'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
    )
      .eq('league_id', leagueId)
      .order('average', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []) as unknown as HandicapSetting[];
  } catch (err) {
    throw err instanceof Error
      ? err
      : new Error('Unable to load handicap settings.');
  }
};
