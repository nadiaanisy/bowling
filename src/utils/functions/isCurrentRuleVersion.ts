import { HandicapSetting } from '../interfaces';
import { sameNumberOrNull } from './sameNumberOrNull';

/** Checks whether a Handicap rule still matches its saved history snapshot. */
export const isCurrentRuleVersion = (
  current: HandicapSetting,
  snapshot: Record<string, unknown>,
): boolean =>
  ['average', 'men_handicap', 'women_handicap'].every(
    (key) =>
      Object.prototype.hasOwnProperty.call(snapshot, key) &&
      sameNumberOrNull(current[key as keyof HandicapSetting], snapshot[key]),
  );
