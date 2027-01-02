import {
  HandicapChangeHistory,
  HandicapValues
} from '../interfaces';
import {
  deleteHelper,
  getHelper,
  updateHelper,
} from '../supabase/supabaseHelper';
import { table } from '../constants/db';
import { loadRule } from '../functions/loadRule';
import { addHandicapSetting } from './addHandicapSetting';
import { isCurrentRuleVersion } from '../functions/isCurrentRuleVersion';
import { ensureWithinCurrentMaximums } from '../functions/ensureWithinCurrentMaximums';

/** Restores a previous rule or League Setup Handicap configuration snapshot. */
export const undoHandicapChange = async (
  entry: HandicapChangeHistory,
  leagueId: string | number,
): Promise<{ message: string; setupConfig?: Record<string, unknown> }> => {
  // 1. Validate numeric values
  const isValidNumber = (value: unknown): boolean =>
    value !== null &&
    value !== undefined &&
    value !== '' &&
    Number.isFinite(Number(value));

  // 2. Validate and normalize saved Handicap values
  const getHandicapValues = (
    values: Record<string, unknown>,
  ): HandicapValues => {
    if (
      !isValidNumber(values.average) ||
      !isValidNumber(values.men_handicap) ||
      (values.women_handicap !== null && !isValidNumber(values.women_handicap))
    ) {
      throw new Error('This history entry contains invalid Handicap values.');
    }

    const average = Number(values.average);
    const men = Number(values.men_handicap);
    const women =
      values.women_handicap === null ? null : Number(values.women_handicap);

    if (average < 0) {
      throw new Error('Average cannot be negative.');
    }

    if (!Number.isInteger(men) || men < 0) {
      throw new Error("Men's handicap must be a non-negative whole number.");
    }

    if (women !== null && (!Number.isInteger(women) || women < 0)) {
      throw new Error("Women's handicap must be a non-negative whole number.");
    }

    return { average, men, women };
  };

  // 3. Verify league ownership
  if (String(entry.league_id) !== String(leagueId)) {
    throw new Error('This history entry belongs to a different league.');
  }

  // 4. Restore League Setup Handicap configuration
  if (entry.entity_type === 'league_config') {
    if (entry.action !== 'updated') {
      throw new Error('This League Setup history entry cannot be restored.');
    }

    const { data, error: readError } = await getHelper(
      table.leagues,
      'id, setup_config',
    )
      .eq('id', leagueId)
      .maybeSingle();

    if (readError) {
      throw new Error(`Unable to load League Setup: ${readError.message}`);
    }

    const league = data as unknown as {
      id: string | number;
      setup_config: Record<string, unknown> | null;
    } | null;

    if (!league) {
      throw new Error('The league could not be found.');
    }

    const before = entry.before_values ?? {};
    const after = entry.after_values ?? {};
    const current = league.setup_config ?? {};

    const keys = Array.from(
      new Set([...Object.keys(before), ...Object.keys(after)]),
    );

    if (keys.length === 0) {
      throw new Error(
        'This history entry has no Handicap settings to restore.',
      );
    }

    // 5. Verify that current values still match the saved snapshot
    for (const key of keys) {
      const expected = Object.prototype.hasOwnProperty.call(after, key)
        ? after[key]
        : undefined;

      const actual = Object.prototype.hasOwnProperty.call(current, key)
        ? current[key]
        : undefined;

      if (JSON.stringify(actual) !== JSON.stringify(expected)) {
        throw new Error(
          'These Handicap settings have changed since this history entry. Refresh history and restore the latest change instead.',
        );
      }
    }

    // 6. Restore previous configuration values
    const restored = { ...current };

    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(before, key)) {
        restored[key] = before[key];
      } else {
        delete restored[key];
      }
    }

    // 7. Validate existing rules against restored maximums
    const restoredEnabled =
      (restored.enable_handicap === true ||
        restored.enable_handicap === 'true') &&
      restored.calculation_method !== 'No handicap';

    if (restoredEnabled) {
      const { data: ruleData, error: rulesError } = await getHelper(
        table.handicapSettings,
        'average, men_handicap, women_handicap',
      ).eq('league_id', leagueId);

      if (rulesError) {
        throw new Error(
          `Unable to verify existing Handicap rules: ${rulesError.message}`,
        );
      }

      const existingRules = (ruleData ?? []) as unknown as Array<{
        average: number;
        men_handicap: number;
        women_handicap: number | null;
      }>;

      const menMaximum = Number(restored.men_maximum);
      const womenMaximum = Number(restored.ladies_maximum);

      if (!Number.isFinite(menMaximum) || !Number.isFinite(womenMaximum)) {
        throw new Error('The restored Handicap maximum values are invalid.');
      }

      const overMaximum = existingRules.filter(
        (rule) =>
          Number(rule.men_handicap) > menMaximum ||
          (rule.women_handicap !== null &&
            Number(rule.women_handicap) > womenMaximum),
      );

      if (overMaximum.length > 0) {
        throw new Error(
          `Cannot restore these settings because existing rules exceed the restored maximums. Review AVG: ${overMaximum
            .map((rule) => rule.average)
            .join(', ')}.`,
        );
      }
    }

    // 8. Update League Setup
    const { data: updatedRow, error } = await updateHelper(table.leagues, {
      setup_config: restored,
      updated_at: new Date().toISOString(),
    })
      .eq('id', leagueId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to restore League Setup: ${error.message}`);
    }

    if (!updatedRow) {
      throw new Error('League Setup was not updated.');
    }

    return {
      message: 'Previous Handicap settings restored.',
      setupConfig: restored,
    };
  }

  // 9. Reject unsupported history entry types
  // Replace 'handicap_rule' if your database uses a different entity_type.
  if (entry.entity_type !== 'handicap_rule') {
    throw new Error('Unsupported history entry type.');
  }

  if (entry.entity_id === null) {
    throw new Error('This history entry does not identify a Handicap rule.');
  }

  const current = await loadRule(entry.entity_id, leagueId);

  // 10. Undo a created rule
  if (entry.action === 'created') {
    const after = entry.after_values;

    if (!current || !after || !isCurrentRuleVersion(current, after)) {
      throw new Error(
        'This rule has changed since it was added. Refresh history and restore the latest change instead.',
      );
    }

    const { data, error } = await deleteHelper(table.handicapSettings)
      .eq('id', entry.entity_id)
      .eq('league_id', leagueId)
      .select('id');

    if (error) {
      throw new Error(`Unable to undo the added rule: ${error.message}`);
    }

    if (!data?.length) {
      throw new Error('The rule was not deleted.');
    }

    return { message: 'Added rule undone.' };
  }

  // 11. Undo an updated rule
  if (entry.action === 'updated') {
    const before = entry.before_values;
    const after = entry.after_values;

    if (
      !current ||
      !before ||
      !after ||
      !isCurrentRuleVersion(current, after)
    ) {
      throw new Error(
        'This rule has changed since this history entry. Refresh history and restore the latest change instead.',
      );
    }

    const { average, men, women } = getHandicapValues(before);

    await ensureWithinCurrentMaximums(leagueId, men, women);

    const { data, error } = await updateHelper(table.handicapSettings, {
      average,
      men_handicap: men,
      women_handicap: women,
      updated_at: new Date().toISOString(),
    })
      .eq('id', entry.entity_id)
      .eq('league_id', leagueId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`Unable to restore the rule: ${error.message}`);
    }

    if (!data) {
      throw new Error('The rule was not updated.');
    }

    return {
      message: 'Previous rule values restored.',
    };
  }

  // 12. Restore a deleted rule
  if (entry.action === 'deleted') {
    const before = entry.before_values;

    if (!before) {
      throw new Error('This deleted rule has no saved values to restore.');
    }

    if (current) {
      throw new Error(
        'A rule with this ID already exists. Refresh history before restoring.',
      );
    }

    const { average, men, women } = getHandicapValues(before);

    await ensureWithinCurrentMaximums(leagueId, men, women);

    await addHandicapSetting(leagueId, average, men, women);

    return {
      message: 'Deleted rule restored.',
    };
  }

  // 13. Reject unsupported actions
  throw new Error('This history action cannot be restored.');
};
