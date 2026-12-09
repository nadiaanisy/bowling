import { addMatchResults } from '../../utils/api/add';
import { getAllMatchesDataByWeekAndBlock } from '../../utils/api/get';
import { handleGetActivePlayersForTeam } from '../../functions/scores';
import { Button } from '../../components/button';
import { Loader2 } from 'lucide-react';

type SaveMatchButtonProps = {
  index: number;
  match: any;
  weekInScores: string;
  blockNumber: number | null;
  selectedLeague: string | number | null;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  activePlayers: any;
  playerScores: any;
  savedMatches: number[];
  setPlayerScores: any;
  setScores: any;
  setSavedMatches: any;
  isSaving: boolean;
  isSavingScores: boolean;
  setSavingMatchIndex: (index: number | null) => void;
  editingSaved: boolean;
  hasUnsavedChanges: boolean;
  onSaved: () => void;
  pointTotals?: { team1: number; team2: number };
};

export default function SaveMatchButton({
  index,
  match,
  weekInScores,
  blockNumber,
  selectedLeague,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  activePlayers,
  playerScores,
  savedMatches,
  setPlayerScores,
  setScores,
  setSavedMatches,
  isSaving,
  isSavingScores,
  setSavingMatchIndex,
  editingSaved,
  hasUnsavedChanges,
  onSaved,
  pointTotals,
}: SaveMatchButtonProps) {
  const team1 = match.team1;
  const team2 = match.team2;

  const activeForTeam1 =
    handleGetActivePlayersForTeam(index, 1, team1, activePlayers) || [];
  const activeForTeam2 =
    handleGetActivePlayersForTeam(index, 2, team2, activePlayers) || [];

  const isActivePlayerComplete = (teamNum: 1 | 2, playerId: any) => {
    const teamScores = playerScores?.[index]?.[`team${teamNum}`] || {};
    const scoresObj = teamScores[playerId];
    if (!scoresObj) return false;

    return Array.from(
      { length: gamesPerWeek },
      (_, i) => scoresObj[`game${i + 1}`],
    ).every((score) => score !== undefined && score !== '');
  };

  const team1AllActiveComplete =
    activeForTeam1.length > 0 &&
    activeForTeam1.every((p: any) => isActivePlayerComplete(1, p.id));

  const team2AllActiveComplete =
    activeForTeam2.length > 0 &&
    activeForTeam2.every((p: any) => isActivePlayerComplete(2, p.id));

  const team1IsBlind = team1?.name?.toLowerCase() === 'blind';
  const team2IsBlind = team2?.name?.toLowerCase() === 'blind';

  let canSave = false;
  if (team1IsBlind && team2AllActiveComplete) canSave = true;
  else if (team2IsBlind && team1AllActiveComplete) canSave = true;
  else if (
    !team1IsBlind &&
    !team2IsBlind &&
    team1AllActiveComplete &&
    team2AllActiveComplete
  ) {
    canSave = true;
  }

  const isHidden = savedMatches.includes(index) || match.hasScore;

  return (
    <Button
      onClick={async () => {
        if (isSavingScores) return;
        setSavingMatchIndex(index);
        try {
          const saved = await addMatchResults(
            index,
            match,
            playerScores,
            setPlayerScores,
            async (week: any, block: any) => {
              const data = await getAllMatchesDataByWeekAndBlock(
                week,
                block,
                selectedLeague as string | number,
              );
              const updatedMatch = data.find(
                (item) => String(item.match_id) === String(match.match_id),
              );
              if (updatedMatch) {
                setScores((current: any[]) =>
                  current.map((item) =>
                    String(item.match_id) === String(match.match_id)
                      ? updatedMatch
                      : item,
                  ),
                );
              }
            },
            weekInScores,
            blockNumber as number,
            () => {},
            activePlayers,
            selectedLeague,
            gamesPerWeek,
            playersPerGame,
            blindScore,
            false,
            true,
            pointTotals,
          );
          if (saved) {
            setSavedMatches((prev: number[]) =>
              Array.from(new Set([...prev, index])),
            );
            onSaved();
          }
        } finally {
          setSavingMatchIndex(null);
        }
      }}
      hidden={isHidden && !editingSaved}
      disabled={
        !canSave ||
        isSavingScores ||
        isSaving ||
        (editingSaved && !hasUnsavedChanges)
      }
      className={
        !canSave ||
        isSavingScores ||
        isSaving ||
        (editingSaved && !hasUnsavedChanges)
          ? 'opacity-50 cursor-not-allowed'
          : ''
      }
      title={
        editingSaved && !hasUnsavedChanges
          ? 'Change a score, player, lineup, or total points before saving.'
          : !canSave
            ? team1IsBlind || team2IsBlind
              ? 'Enter all scores for the non-blind team'
              : 'All inserted players must have scores entered for both teams'
            : ''
      }
    >
      {isSaving ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : editingSaved ? (
        'Save Changes'
      ) : (
        'Save Match Scores'
      )}
    </Button>
  );
}
