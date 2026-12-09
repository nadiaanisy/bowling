import {
Dispatch,
SetStateAction
} from 'react';
import {
LeagueMember,
MatchData
} from './interfaces';
import type { LucideIcon } from 'lucide-react';

export type Player = {
  id: string | number;
  name: string;
  status?: string | null;
  type?: string | null;
  archived_at?: string | null;
};

export type Team = {
  id: string | number;
  name: string;
  members: Player[];
  archived_at?: string | null;
};

export type AdvancedPlayerFiltersValue = {
  playerName: string;
  teamId: string;
  status: string;
  playerType: string;
};

export type MatchesByBlock = Record<string, MatchData[]>;
export type NavigationItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  available?: boolean;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

export type BlockSetupDialogField = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'time' | 'select' | 'toggle' | 'check';
  placeholder?: string;
  hint?: string;
  options?: string[];
  required?: boolean;
};

export type BlockSetupDialogGroup = {
  title: string;
  fields: BlockSetupDialogField[];
};

export type BlockSetupDialogFormValues = Record<string, string | boolean>;

export type HandicapChangeAction = 'created' | 'updated' | 'deleted';

export type HandicapChangeEntityType = 'handicap_rule' | 'league_config';

export type PlayerRow = LeagueMember & { teamName: string };
export type PendingPlayerAction = {
  action: 'archive' | 'delete';
  players: PlayerRow[];
} | null;

export type BowlerCategory = 'graded' | 'open' | 'unclassified';

export type PlayerProfileInput = {
  average: number | null;
  gender: string | null;
  bowlerCategory?: 'graded' | 'open';
};

export type TeamStanding = {
  id: string;
  name: string;
  matches: number;
  games: number;
  wins: number;
  points: number;
  pins: number;
};

export type WeeklyStatistic = {
  blockId: string;
  blockNumber: number;
  week: number;
  matches: number;
  completed: number;
  totalPins: number;
};

export type BlockTeamPoints = {
  blockId: string;
  blockNumber: number;
  teams: TeamStanding[];
};

export type LeagueStatistics = {
  matches: MatchData[];
  standings: TeamStanding[];
  weekly: WeeklyStatistic[];
  pointsByBlock: BlockTeamPoints[];
};

export type ScoreRecord = Record<string, any>;

export type LaneAssignmentMatch = {
  lane: string;
  team1Name: string;
  team2Name: string;
  team1Id: string;
  team2Id: string;
};

export type TimetableImportDialogState = {
  open: boolean;
  fileName: string;
  matches: LaneAssignmentMatch[];
  sessionDate: string;
  weekNumber: string;
  blockId: string;
  scheduleType: 'regular' | 'pre_bowl' | 'post_bowl';
  isReading: boolean;
  isSaving: boolean;
  error: string;
};

export type MatchPointsSummary = {
  complete: boolean;
  blindMatch: boolean;
  team1: {
    name: string;
    teamGames: number;
    teamOverall: number;
    teamSeries: number;
    individual: number;
    bonuses: number;
    peterson: number;
    gamePoints: number[];
    total: number;
  };
  team2: {
    name: string;
    teamGames: number;
    teamOverall: number;
    teamSeries: number;
    individual: number;
    bonuses: number;
    peterson: number;
    gamePoints: number[];
    total: number;
  };
};

export type HandicapCaps = { enabled: boolean; men: number; women: number };

export type LeagueSetupFieldUpdaterOptions = {
  key: string;
  value: string | boolean;
  previewMode: boolean;
  groups: BlockSetupDialogGroup[][];
  setPreviewHasChanges: (changed: boolean) => void;
  setSavedSteps: Dispatch<SetStateAction<number[]>>;
  setTouchedFields: Dispatch<SetStateAction<Record<string, boolean>>>;
  setRejectedInputErrors: Dispatch<SetStateAction<Record<string, string>>>;
  setValues: Dispatch<SetStateAction<Record<string, string | boolean>>>;
};

export type RecapPlayer = {
  name: string;
  handicap: number;
  games: number[];
  lineId: string;
};

export type RecapTeam = {
  lane: number;
  name: string;
  players: RecapPlayer[];
  expectedPoints: number | null;
};

export type ParsedRecap = {
  date: string | null;
  week: number | null;
  teams: RecapTeam[];
};

export type RecapMatchMapping = {
  matchIndex: number;
  match: any;
  team1: RecapTeam;
  team2: RecapTeam;
};

export type AnalyticsScoreType = 'scratch' | 'handicap' | 'total';
