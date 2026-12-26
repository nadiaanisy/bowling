import { League } from '../interfaces';
import { table } from '../constants/db';
import { insertHelper } from '../supabase/supabaseHelper';

/* Creates a new league and returns its details. */
export const addLeague = async (
  name: string,
  userId: string | number,
): Promise<League> => {
  const createdAt = new Date().toISOString();

  const { data, error } = await insertHelper(table.leagues, {
    name,
    user_id: userId,
    created_at: createdAt,
  })
    .select('id, name, user_id, created_at, updated_at')
    .single();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error('COMMON.ERROR.LEAGUE_CREATE_NOT_CONFIRMED');
  }

  return data as unknown as League;
};
