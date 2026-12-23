import {
  sql_query,
  table
} from '../constants/db';
import { League } from '../interfaces';
import { getHelper } from '../supabase/supabaseHelper';

/* Fetches leagues associated with the specified user. */
export const getLeaguesByUser = async (
  userId: string | number,
): Promise<League[]> => {
  const { data, error } = await getHelper(table.leagues, sql_query.all)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as League[];
};
