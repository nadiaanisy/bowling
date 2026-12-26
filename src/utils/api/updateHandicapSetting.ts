import {
  getHelper,
  updateHelper
} from '../supabase/supabaseHelper';
import { table } from '../constants/db';
import { HandicapSetting } from '../interfaces';

/* Updates a gender-specific handicap setting and its timestamp. */
export const updateHandicapSetting = async (
  id: string | number,
  leagueId: string | number,
  average: number,
  menHandicap: number,
  womenHandicap: number | null,
): Promise<HandicapSetting> => {
  // 1. Validate average
  if (!Number.isFinite(average) || average < 0) {
    throw new Error('Average must be a valid non-negative number.');
  }

  // 2. Check for duplicate average within the league
  const { data: duplicate, error: duplicateError } = await getHelper(
    table.handicapSettings,
    'id',
  )
    .eq('league_id', leagueId)
    .eq('average', average)
    .neq('id', id)
    .maybeSingle();

  if (duplicateError) {
    throw new Error(
      `Unable to check for duplicate average: ${duplicateError.message}`,
    );
  }

  if (duplicate) {
    throw new Error(`AVG ${average} already exists in this league.`);
  }

  // 3. Validate men's handicap
  if (!Number.isInteger(menHandicap) || menHandicap < 0) {
    throw new Error("Men's handicap must be a non-negative whole number.");
  }

  // 4. Validate women's handicap
  if (
    womenHandicap !== null &&
    (!Number.isInteger(womenHandicap) || womenHandicap < 0)
  ) {
    throw new Error("Women's handicap must be a non-negative whole number.");
  }

  // 5. Update handicap setting
  const updatedAt = new Date().toISOString();

  const { data, error } = await updateHelper(table.handicapSettings, {
    average,
    men_handicap: menHandicap,
    women_handicap: womenHandicap,
    updated_at: updatedAt,
  })
    .eq('id', id)
    .eq('league_id', leagueId)
    .select(
      'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
    )
    .single();

  if (error) {
    throw new Error(`Unable to update handicap: ${error.message}`);
  }

  if (!data) {
    throw new Error('Handicap update returned no data.');
  }

  return data as unknown as HandicapSetting;
};
