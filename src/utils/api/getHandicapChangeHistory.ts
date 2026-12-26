import { HandicapChangeHistory } from '../interfaces';
import { supabase } from '../supabase/supabaseClient';

/** Fetches recent handicap rule and league-configuration changes for an owned league. */
export const getHandicapChangeHistory = async (
  leagueId: string | number,
  limit = 50,
): Promise<HandicapChangeHistory[]> => {
  if (!leagueId) {
    throw new Error('A valid league ID is required.');
  }

  const safeLimit = Math.max(1, Math.min(Math.floor(Number(limit) || 50), 500));

  const { data, error } = await supabase
    .from('handicap_change_history')
    .select(
      'id, league_id, entity_type, entity_id, action, before_values, after_values, actor_id, changed_at',
    )
    .eq('league_id', leagueId)
    .order('changed_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(safeLimit);

  if (error) {
    console.error('Failed to fetch handicap change history:', error);

    throw new Error(`Error fetching handicap change history: ${error.message}`);
  }

  return (data ?? []) as unknown as HandicapChangeHistory[];
};
