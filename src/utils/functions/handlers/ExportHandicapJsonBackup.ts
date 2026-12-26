import {
  HandicapChangeHistory,
  HandicapSetting
} from '../../interfaces';

interface ExportHandicapJsonBackupParams {
  leagueId: string | number;
  rules: HandicapSetting[];
  menMaxHandicap: string;
  womenMaxHandicap: string;
  historyRows: HandicapChangeHistory[];
}

/* Exports a league-level handicap JSON backup. */
export const exportHandicapJsonBackup = ({
  leagueId,
  rules,
  menMaxHandicap,
  womenMaxHandicap,
  historyRows,
}: ExportHandicapJsonBackupParams): void => {
  const backup = {
    format: 'bowling-handicap-backup',
    version: 1,
    exported_at: new Date().toISOString(),
    league_id: leagueId,
    handicap_rules: rules,
    maximum_handicap_settings: {
      men_maximum: Number(menMaxHandicap),
      ladies_maximum: Number(womenMaxHandicap),
    },
    change_history: historyRows,
    notes:
      'This is a league-level export snapshot, not a full database backup or automatic restore file.',
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `handicap-backup-league-${leagueId}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
};
