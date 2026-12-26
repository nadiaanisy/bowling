import {
  getHelper,
  insertHelper
} from '../supabase/supabaseHelper';
import { table } from '../constants/db';
import { HandicapSetting } from '../interfaces';

/** Adds a single Handicap setting for a league. */
export const addHandicapSetting = async (
  leagueId: string | number,
  average: number,
  menHandicap: number,
  womenHandicap: number | null,
): Promise<HandicapSetting> => {
  // 1. Validate inputs
  if (
    leagueId === null ||
    leagueId === undefined ||
    String(leagueId).trim() === ''
  ) {
    throw new Error('A valid league ID is required.');
  }

  if (!Number.isFinite(average) || average < 0) {
    throw new Error('Average must be a valid non-negative number.');
  }

  if (!Number.isInteger(menHandicap) || menHandicap < 0) {
    throw new Error("Men's handicap must be a non-negative whole number.");
  }

  if (
    womenHandicap !== null &&
    (!Number.isInteger(womenHandicap) || womenHandicap < 0)
  ) {
    throw new Error("Women's handicap must be a non-negative whole number.");
  }

  // 2. Check for duplicate average within the league
  const { data: duplicate, error: duplicateError } = await getHelper(
    table.handicapSettings,
    'id',
  )
    .eq('league_id', leagueId)
    .eq('average', average)
    .maybeSingle();

  if (duplicateError) {
    throw new Error(
      `Unable to check for duplicate average: ${duplicateError.message}`,
    );
  }

  if (duplicate) {
    throw new Error(`AVG ${average} already exists in this league.`);
  }

  // 3. Insert Handicap setting
  const now = new Date().toISOString();

  const { data, error } = await insertHelper(table.handicapSettings, {
    league_id: leagueId,
    average,
    men_handicap: menHandicap,
    women_handicap: womenHandicap,
    created_at: now,
    updated_at: now,
  })
    .select(
      'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
    )
    .single();

  if (error) {
    throw new Error(`Unable to add Handicap: ${error.message}`);
  }

  if (!data) {
    throw new Error('Handicap insert returned no data.');
  }

  return data as unknown as HandicapSetting;
};
