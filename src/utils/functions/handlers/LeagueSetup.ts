import type {
  Dispatch,
  ReactNode,
  SetStateAction
} from 'react';
import { toast } from 'sonner';
import {
  errorToastStyle,
  successToastStyle,
} from '../../constants/toast-styles';
import { catchError } from '../toasts';
import { setupLeagueAtomic } from '../../api/setupLeagueAtomic';

/* Validates league setup inputs, saves configuration, and creates blocks. */
export const handleLeagueSetup = async (
  creatingBlocks: boolean,
  setCreatingBlocks: (creating: boolean) => void,
  leagueId: string | number | null,
  blockCount: string,
  gamesPerWeek: string,
  playersPerGame: string,
  startingLane: string,
  totalLanes: string,
  setLeagueBlockStatus: Dispatch<SetStateAction<Record<string, boolean>>>,
  setShowBlockDialog: (open: boolean) => void,
  t: (key: string) => string,
  onSuccess?: (
    updatedAt: string | null,
    gamesPerWeek: number,
    playersPerGame: number,
    startingLane: number,
    totalLanes: number,
  ) => void | Promise<void>,
) => {
  if (creatingBlocks) return;

  setCreatingBlocks(true);

  try {
    if (leagueId === null || leagueId === undefined) {
      toast.error(t('COMMON.ERROR.SELECT_LEAGUE_FIRST'), errorToastStyle);
      return;
    }

    // Require whole-number input; reject empty strings and values like "2abc".
    const parseWholeNumber = (value: string): number | null => {
      const trimmed = value.trim();

      if (!/^\d+$/.test(trimmed)) return null;

      const parsed = Number(trimmed);

      return Number.isSafeInteger(parsed) ? parsed : null;
    };

    const count = parseWholeNumber(blockCount);
    const games = parseWholeNumber(gamesPerWeek);
    const players = parseWholeNumber(playersPerGame);
    const lane = parseWholeNumber(startingLane);
    const lanes = parseWholeNumber(totalLanes);

    if (count === null || count < 1 || count > 10) {
      toast.error(t('LEAGUE_SETUP.ERROR.BLOCK_COUNT'), errorToastStyle);
      return;
    }

    if (games === null || games < 1) {
      toast.error(t('LEAGUE_SETUP.ERROR.GAMES_PER_WEEK'), errorToastStyle);
      return;
    }

    if (players === null || players < 1) {
      toast.error(t('LEAGUE_SETUP.ERROR.PLAYERS_PER_GAME'), errorToastStyle);
      return;
    }

    if (lanes === null || lanes < 1) {
      toast.error(t('LEAGUE_SETUP.ERROR.TOTAL_LANES'), errorToastStyle);
      return;
    }

    if (lane === null || lane < 1) {
      toast.error(t('LEAGUE_SETUP.ERROR.STARTING_LANE'), errorToastStyle);
      return;
    }

    if (lane > lanes) {
      toast.error(
        t('LEAGUE_SETUP.ERROR.STARTING_LANE_EXCEEDS_TOTAL'),
        errorToastStyle,
      );
      return;
    }

    /* --- Save League Setup --- */
    const updatedAt = await setupLeagueAtomic(
      leagueId,
      count,
      games,
      players,
      lane,
      lanes,
    );

    if (!updatedAt) {
      toast.error(t('LEAGUE_SETUP.ERROR.SAVE_FAILED'), errorToastStyle);
      return;
    }

    /* --- Update UI --- */
    await onSuccess?.(updatedAt, games, players, lane, lanes);

    setLeagueBlockStatus((currentStatus) => ({
      ...currentStatus,
      [String(leagueId)]: true,
    }));

    setShowBlockDialog(false);

    toast.success(t('LEAGUE_SETUP.SUCCESS.COMPLETED'), successToastStyle);
  } catch (err) {
    catchError(t('LEAGUE_SETUP.ERROR.SETUP_FAILED'), err, t);
  } finally {
    setCreatingBlocks(false);
  }
};
