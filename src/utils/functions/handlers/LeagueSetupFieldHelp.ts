import t from '../../translation';
import { BlockSetupDialogField } from '../../type';

/* Resolves the tooltip text for a league setup field. */
export const getLeagueSetupFieldHelp = (
  field: BlockSetupDialogField,
  descriptions: Record<string, string>,
): string => {
  const description = descriptions[field.key] ?? field.hint;

  return description
    ? t(description)
    : t('LEAGUE_SETUP.FIELD_HELP.DEFAULT').replace('{{field}}', field.label);
};
