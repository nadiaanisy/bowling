import { table } from '../constants/db';
import { getHelper } from '../supabase/supabaseHelper';

/** Ensures restored Handicap values do not exceed the league's current maximums. */
export const ensureWithinCurrentMaximums = async (
  leagueId: string | number,
  men: number,
  women: number | null,
): Promise<void> => {
  const { data, error } = await getHelper(table.leagues, 'setup_config')
    .eq('id', leagueId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to verify Handicap limits: ${error.message}`);
  }

  if (!data) {
    throw new Error('The league could not be found.');
  }

  const setup = (
    data as unknown as {
      setup_config?: Record<string, unknown> | null;
    }
  ).setup_config;

  const enabled =
    (setup?.enable_handicap === true || setup?.enable_handicap === 'true') &&
    setup?.calculation_method !== 'No handicap';

  if (!enabled) return;

  const menMaximum = Number(setup?.men_maximum);
  const womenMaximum = Number(setup?.ladies_maximum);

  if (!Number.isFinite(menMaximum) || !Number.isFinite(womenMaximum)) {
    throw new Error('Current league Handicap maximums are missing or invalid.');
  }

  if (!Number.isFinite(men) || (women !== null && !Number.isFinite(women))) {
    throw new Error('The Handicap values to restore are invalid.');
  }

  if (men > menMaximum || (women !== null && women > womenMaximum)) {
    throw new Error(
      `This restore exceeds current league maximums (men ${menMaximum}, women ${womenMaximum}). Update League Setup first if this value should be allowed.`,
    );
  }
};
