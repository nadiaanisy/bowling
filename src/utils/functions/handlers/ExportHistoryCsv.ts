import { csvCell } from './CsvCell';
import { downloadFile } from './DownloadFile';
import { HandicapChangeHistory } from '../../interfaces';

/* Exports handicap change history as CSV. */
export const exportHistoryCsv = (
  leagueId: string | number,
  historyRows: HandicapChangeHistory[],
): void => {
  const fields = [
    'id',
    'league_id',
    'entity_type',
    'entity_id',
    'action',
    'before_values',
    'after_values',
    'actor_id',
    'changed_at',
  ] as const;

  const rows = [
    fields,
    ...historyRows.map((entry) => fields.map((field) => entry[field])),
  ];

  downloadFile(
    `handicap-history-league-${leagueId}.csv`,
    rows.map((row) => row.map(csvCell).join(',')).join('\r\n'),
    'text/csv;charset=utf-8',
  );
};
