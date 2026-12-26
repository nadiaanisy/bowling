import type {
  Dispatch,
  ReactNode,
  SetStateAction
} from 'react';
import {
  askConfirm,
  catchError
} from '../toasts';
import { toast } from 'sonner';
import {
  errorToastStyle,
  successToastStyle,
} from '../../constants/toast-styles';
import { League } from '../../interfaces';
import { deleteLeagueWithData } from '../../api/deleteLeagueWithData';

/* Confirms league deletion and removes its data and related UI state. */
export const handleDeleteLeague = (
  leagueId: string | number,
  leagueName: string,
  setListOfLeaguesByUser: Dispatch<SetStateAction<League[]>>,
  setLeagueBlockStatus: Dispatch<SetStateAction<Record<string, boolean>>>,
  setTeamCounts: Dispatch<SetStateAction<Record<string, number>>>,
  setConfirmMessage: (message: ReactNode) => void,
  setConfirmAction: Dispatch<SetStateAction<() => void | Promise<void>>>,
  setConfirmOpen: (open: boolean) => void,
  t: (key: string) => string,
) => {
  askConfirm(
    `${t('COMMON.CONFIRM.DELETE_LEAGUE')} "${leagueName}"?`,
    async () => {
      if (leagueId === null || leagueId === undefined) {
        toast.error(t('COMMON.ERROR.SELECT_LEAGUE_FIRST'), errorToastStyle);
        return;
      }

      try {
        const leagueDeleted = await deleteLeagueWithData(leagueId);

        if (leagueDeleted !== true) {
          throw new Error(t('COMMON.ERROR.LEAGUE_DELETE_NOT_CONFIRMED'));
        }

        toast.success(t('COMMON.SUCCESS.LEAGUE_DELETED'), successToastStyle);

        setListOfLeaguesByUser((currentLeagues) =>
          currentLeagues.filter((league) => league.id !== leagueId),
        );

        setLeagueBlockStatus((currentStatus) => {
          const nextStatus = { ...currentStatus };
          delete nextStatus[String(leagueId)];
          return nextStatus;
        });

        setTeamCounts((currentCounts) => {
          const nextCounts = { ...currentCounts };
          delete nextCounts[String(leagueId)];
          return nextCounts;
        });
      } catch (err) {
        catchError(t('COMMON.ERROR.DELETE_LEAGUE'), err, t);
        throw err;
      }
    },
    setConfirmMessage,
    setConfirmAction,
    setConfirmOpen,
  );
};
