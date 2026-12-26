import { csvCell } from './CsvCell';
import { downloadFile } from './DownloadFile';
import { HandicapSetting } from '../../interfaces';

/* Exports handicap rules as CSV. */
export const exportRulesCsv = (
  leagueId: string | number,
  rules: HandicapSetting[],
): void => {
  const rows = [
    ['average', 'men_handicap', 'women_handicap', 'id'],
    ...rules.map((rule) => [
      rule.average,
      rule.men_handicap,
      rule.women_handicap,
      rule.id,
    ]),
  ];

  downloadFile(
    `handicap-rules-league-${leagueId}.csv`,
    rows.map((row) => row.map(csvCell).join(',')).join('\r\n'),
    'text/csv;charset=utf-8',
  );
};
