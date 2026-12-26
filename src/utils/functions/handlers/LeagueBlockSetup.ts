import { toast } from 'sonner';
import { errorToastStyle } from '../../constants/toast-styles';

/* Opens the setup dialog for an existing league without blocks. */
export const handleLeagueBlockSetup = async (
  leagueId: string | number,
  leagueName: string,
  hasBlocks: boolean,
  selectLeague: (league: {
    id: string | number;
    hasBlocks?: boolean;
  }) => Promise<boolean>,
  setSelectedLeagueId: (leagueId: string | number) => void,
  setSelectedLeagueName: (leagueName: string) => void,
  setShowBlockDialog: (open: boolean) => void,
  t: (key: string) => string,
): Promise<void> => {
  setSelectedLeagueId(leagueId);
  setSelectedLeagueName(leagueName);

  try {
    const leagueHasBlocks = await selectLeague({
      id: leagueId,
      hasBlocks,
    });

    if (!leagueHasBlocks) {
      setShowBlockDialog(true);
    }
  } catch {
    toast.error(t('COMMON.ERROR.SELECT_LEAGUE'), errorToastStyle);
  }
};
