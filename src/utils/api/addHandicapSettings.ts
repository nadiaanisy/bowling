import {
  getHelper,
  insertHelper
} from '../supabase/supabaseHelper';
import { table } from '../constants/db';
import { HandicapSetting } from '../interfaces';

/* Adds multiple handicap settings for a league. */
export const addHandicapSettings = async (
  leagueId: string | number,
  settings: Array<{
    average: number;
    men_handicap: number;
    women_handicap: number | null;
  }>,
): Promise<HandicapSetting[]> => {
  if (settings.length === 0) {
    return [];
  }

  // 1. Validate all settings
  const invalid = settings.some(
    (setting) =>
      !Number.isFinite(setting.average) ||
      setting.average < 0 ||
      !Number.isInteger(setting.men_handicap) ||
      setting.men_handicap < 0 ||
      (setting.women_handicap !== null &&
        (!Number.isInteger(setting.women_handicap) ||
          setting.women_handicap < 0)),
  );

  if (invalid) {
    throw new Error(
      'Averages must be non-negative numbers; handicaps must be non-negative whole numbers.',
    );
  }

  // 2. Check for duplicate averages within the import
  const requestedAverages = settings.map((setting) => setting.average);

  if (new Set(requestedAverages).size !== requestedAverages.length) {
    throw new Error('The import contains duplicate averages.');
  }

  // 3. Check for existing averages within the league
  const { data: duplicates, error: duplicateError } = await getHelper(
    table.handicapSettings,
    'average',
  )
    .eq('league_id', leagueId)
    .in('average', requestedAverages);

  if (duplicateError) {
    throw new Error(
      `Unable to check for duplicate averages: ${duplicateError.message}`,
    );
  }

  const duplicateRows = (duplicates ?? []) as unknown as Array<{
    average: number;
  }>;

  if (duplicateRows.length > 0) {
    throw new Error(
      `AVG ${duplicateRows.map((row) => row.average).join(', ')} already exists in this league.`,
    );
  }

  // 4. Prepare rows for insertion
  const now = new Date().toISOString();

  const rows = settings.map((setting) => ({
    league_id: leagueId,
    average: setting.average,
    men_handicap: setting.men_handicap,
    women_handicap: setting.women_handicap,
    created_at: now,
    updated_at: now,
  }));

  // 5. Insert all settings
  const { data, error } = await insertHelper(
    table.handicapSettings,
    rows,
  ).select(
    'id, league_id, average, men_handicap, women_handicap, created_at, updated_at',
  );

  if (error) {
    throw new Error(`Unable to add handicap rules: ${error.message}`);
  }

  if (!data || data.length !== settings.length) {
    throw new Error(
      'The number of inserted handicap rules did not match the requested count.',
    );
  }

  return data as unknown as HandicapSetting[];
};
