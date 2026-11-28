import type {
LeagueBlock,
MatchData
} from '../interfaces';

export const SCORES_INITIAL_WEEK = '';
export const SCORES_INITIAL_MATCHES: MatchData[] = [];
export const SCORES_INITIAL_WEEKS: number[] = [];
export const SCORES_INITIAL_ACTIVE_PLAYERS: Record<
  number,
  { team1: Array<string | number>; team2: Array<string | number> }
> = {};
export const SCORES_INITIAL_PLAYER_DROPDOWNS: Record<
  number,
  Record<number, string>
> = {};
export const SCORES_INITIAL_PLAYER_SCORES: Record<
  number,
  Record<string, Record<string, Record<string, string>>>
> = {};
export const SCORES_INITIAL_SAVED_MATCHES: number[] = [];
export const SCORES_INITIAL_BLOCK_NUMBER: number | null = null;
export const SCORES_INITIAL_BLOCKS: LeagueBlock[] = [];
export const SCORES_INITIAL_LOADING = false;
export const SCORES_INITIAL_LOAD_ERROR = '';
export const SCORES_INITIAL_PLAYER_DIALOG_OPEN = false;
export const SCORES_INITIAL_PLAYER_TEAM_ID = '';
export const SCORES_INITIAL_PLAYER_NAME = '';
export const SCORES_INITIAL_PLAYER_TYPE = 'regular' as const;
export const SCORES_INITIAL_PLAYER_GENDER = '';
export const SCORES_INITIAL_PLAYER_CREATING = false;
export const SCORES_INITIAL_HANDICAP_SETTINGS = [];
