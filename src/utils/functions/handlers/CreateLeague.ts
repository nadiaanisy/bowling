import type {
  Dispatch,
  SetStateAction
} from 'react';
import { toast } from 'sonner';
import {
  errorToastStyle,
  successToastStyle,
} from '../../constants/toast-styles';
import { catchError } from '../toasts';
import { League } from '../../interfaces';
import { addLeague } from '../../api/addLeague';

/* Validates input and creates a new league for the current user. */
export const handleCreateLeague = async (
  creatingLeague: boolean,
  setCreatingLeague: (creating: boolean) => void,
  leagueName: string,
  userId: string | number | null | undefined,
  setListOfLeaguesByUser: Dispatch<SetStateAction<League[]>>,
  setNewLeagueName: (name: string) => void,
  setShowCreateLeagueDialog: (open: boolean) => void,
  t: (key: string) => string,
) => {
  if (creatingLeague) return;

  setCreatingLeague(true);

  try {
    const name = leagueName.trim();

    if (!name) {
      toast.error(t('COMMON.ERROR.LEAGUE_NAME_REQUIRED'), errorToastStyle);
      return;
    }

    if (userId === null || userId === undefined) {
      toast.error(t('COMMON.ERROR.USER_NOT_IDENTIFIED'), errorToastStyle);
      return;
    }

    const league = await addLeague(name, userId);

    setListOfLeaguesByUser((currentLeagues) => [...currentLeagues, league]);

    setNewLeagueName('');
    setShowCreateLeagueDialog(false);

    toast.success(t('COMMON.SUCCESS.LEAGUE_CREATED'), successToastStyle);
  } catch (err) {
    catchError(t('COMMON.ERROR.CREATE_LEAGUE'), err, t);
  } finally {
    setCreatingLeague(false);
  }
};
