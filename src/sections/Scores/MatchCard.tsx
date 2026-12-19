import {
  useRef,
  useState
} from 'react';
import ScoreTeamSection from './TeamSection';
import PointsSummary from './PointsSummary';
import { useScoreMatchEditState } from '../../utils/hooks';
import SaveMatchButton from './SaveMatchButton';
import { getAllMatchesDataByWeekAndBlock } from '../../utils/api/get';
import {
  Card,
  CardContent
} from '../../components/card';
import { Badge } from '../../components/badge';
import {
  calculateMatchPoints,
  calculateIndividualPlayerPoints,
  getIndividualGameWinners,
} from '../../functions/scores';
import { revertSavedTeamToDraft } from '../../utils/api/delete';
import type { HandicapSetting } from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/accordion';
import { formatPoints } from '../../functions/formatPoints';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/alert-dialog';
import { Loader2 } from 'lucide-react';

type ScoreMatchCardProps = {
  match: any;
  index: number;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  scores: any[];
  activePlayers: any;
  selectedPlayerDropdown: any;
  playerScores: any;
  savedMatches: number[];
  selectedLeague: string | number | null;
  weekInScores: string;
  blockNumber: number | null;
  setActivePlayers: any;
  setSelectedPlayerDropdown: any;
  setPlayerScores: any;
  setScores: any;
  setSavedMatches: any;
  onAddPlayer: (team: any) => void;
  setupConfig: Record<string, unknown>;
  handicapSettings: HandicapSetting[];
  savingMatchIndex: number | null;
  setSavingMatchIndex: (index: number | null) => void;
  savingMatchButtonKey: string | null;
  setSavingMatchButtonKey: (key: string | null) => void;
};

export default function ScoreMatchCard({
  match,
  index,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  scores,
  activePlayers,
  selectedPlayerDropdown,
  playerScores,
  savedMatches,
  selectedLeague,
  weekInScores,
  blockNumber,
  setActivePlayers,
  setSelectedPlayerDropdown,
  setPlayerScores,
  setScores,
  setSavedMatches,
  onAddPlayer,
  setupConfig,
  handicapSettings,
  savingMatchIndex,
  setSavingMatchIndex,
  savingMatchButtonKey,
  setSavingMatchButtonKey,
}: ScoreMatchCardProps) {
  const matchPanelRef = useRef<HTMLDivElement>(null);
  const [revertConfirmSide, setRevertConfirmSide] = useState<
    'team1' | 'team2' | null
  >(null);
  const {
    editingSaved,
    setEditingSaved,
    pointDraft,
    setPointDraft,
    pointsChanged,
    setPointsChanged,
    editSnapshot,
    setEditSnapshot,
  } = useScoreMatchEditState();
  const isSaving = savingMatchIndex === index;
  const isSavingScores = savingMatchIndex !== null;
  const team1 = match.team1;
  const team2 = match.team2;
  const scoringConfig = { ...setupConfig, players_per_game: playersPerGame };
  const teamHasFullScore = (team: any, teamNumber: 1 | 2) => {
    if (
      String(team?.name ?? '')
        .trim()
        .toLowerCase() === 'blind'
    )
      return true;

    const savedPlayers =
      team?.scoreEntered && !editingSaved ? (team.players ?? []) : [];
    const selectedIds: Array<string | number> =
      team?.scoreEntered && !editingSaved
        ? savedPlayers
          .map((player: any) => player.id)
          .filter((id: unknown) => id != null)
        : (activePlayers?.[index]?.[`team${teamNumber}`] ?? []);
    if (selectedIds.length < playersPerGame) return false;

    return selectedIds.slice(0, playersPerGame).every((playerId) => {
      const savedPlayer = savedPlayers.find(
        (player: any) => String(player.id) === String(playerId),
      );
      const entered =
        playerScores?.[index]?.[`team${teamNumber}`]?.[playerId] ?? {};
      return Array.from({ length: gamesPerWeek }, (_, gameIndex) => {
        const key = `game${gameIndex + 1}`;
        return entered[key] ?? savedPlayer?.[`g${gameIndex + 1}`];
      }).every(
        (score) => score !== undefined && score !== null && score !== '',
      );
    });
  };
  const isMatchComplete =
    teamHasFullScore(team1, 1) && teamHasFullScore(team2, 2);
  const scoreProgress = [team1, team2].reduce(
    (total, team, teamNumberIndex) => {
      if (
        String(team?.name ?? '')
          .trim()
          .toLowerCase() === 'blind'
      )
        return total;
      const teamNumber = (teamNumberIndex + 1) as 1 | 2;
      const savedPlayers =
        team?.scoreEntered && !editingSaved ? (team.players ?? []) : [];
      const playerIds: Array<string | number> =
        team?.scoreEntered && !editingSaved
          ? savedPlayers
            .map((player: any) => player.id)
            .filter((id: unknown) => id != null)
          : (activePlayers?.[index]?.[`team${teamNumber}`] ?? []);
      const entered = playerIds.reduce<number>((count, playerId) => {
        const saved = savedPlayers.find(
          (player: any) => String(player.id) === String(playerId),
        );
        return (
          count +
          Array.from({ length: gamesPerWeek }, (_, gameIndex) => {
            const score =
              playerScores?.[index]?.[`team${teamNumber}`]?.[playerId]?.[
                `game${gameIndex + 1}`
              ] ?? saved?.[`g${gameIndex + 1}`];
            return score !== undefined && score !== null && score !== ''
              ? 1
              : 0;
          }).reduce<number>((sum, value) => sum + value, 0)
        );
      }, 0);
      return {
        entered: total.entered + entered,
        total: total.total + playerIds.length * gamesPerWeek,
      };
    },
    { entered: 0, total: 0 },
  );
  const calculatedPointSummary = calculateMatchPoints({
    match,
    matchIndex: index,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config: scoringConfig,
  });
  const pointSummary = pointDraft
    ? {
      ...calculatedPointSummary,
      team1: {
        ...calculatedPointSummary.team1,
        total: pointDraft.team1.trim() === '' ? 0 : Number(pointDraft.team1),
      },
      team2: {
        ...calculatedPointSummary.team2,
        total: pointDraft.team2.trim() === '' ? 0 : Number(pointDraft.team2),
      },
    }
    : calculatedPointSummary;
  const individualGameWinners = getIndividualGameWinners({
    match,
    matchIndex: index,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config: scoringConfig,
  });
  const individualPlayerPoints = calculateIndividualPlayerPoints({
    match,
    matchIndex: index,
    gamesPerWeek,
    activePlayers,
    playerScores,
    config: scoringConfig,
  });
  const currentMatchLineup = activePlayers?.[index] ?? {};
  const currentMatchScores = playerScores?.[index] ?? {};
  const lineupChanged = editSnapshot
    ? JSON.stringify({
      team1: currentMatchLineup.team1 ?? [],
      team2: currentMatchLineup.team2 ?? [],
      team1ManualOrder: Boolean(currentMatchLineup.team1ManualOrder),
      team2ManualOrder: Boolean(currentMatchLineup.team2ManualOrder),
    }) !==
      JSON.stringify({
        team1: editSnapshot.activePlayers?.team1 ?? [],
        team2: editSnapshot.activePlayers?.team2 ?? [],
        team1ManualOrder: Boolean(editSnapshot.activePlayers?.team1ManualOrder),
        team2ManualOrder: Boolean(editSnapshot.activePlayers?.team2ManualOrder),
      })
    : false;
  const currentPoint1 = Number(pointDraft?.team1 ?? pointSummary.team1.total);
  const currentPoint2 = Number(pointDraft?.team2 ?? pointSummary.team2.total);
  const savedDraftSides: Array<'team1' | 'team2'> =
    match.scoreState?.savedSides ?? [];
  const pointsDifferFromSnapshot =
    Boolean(editSnapshot) &&
    (formatPoints(currentPoint1) !== editSnapshot?.team1Points ||
      formatPoints(currentPoint2) !== editSnapshot?.team2Points);
  const savedPointChanges =
    (savedDraftSides.includes('team1') &&
      formatPoints(currentPoint1) !==
        formatPoints(Number(match.scoreState?.savedPoints?.team1 ?? 0))) ||
    (savedDraftSides.includes('team2') &&
      formatPoints(currentPoint2) !==
        formatPoints(Number(match.scoreState?.savedPoints?.team2 ?? 0)));
  const hasUnsavedChanges =
    (editingSaved &&
      Boolean(editSnapshot) &&
      (JSON.stringify(currentMatchScores) !==
        JSON.stringify(editSnapshot?.playerScores) ||
        lineupChanged ||
        pointsDifferFromSnapshot)) ||
    savedPointChanges;

  const cancelSavedEdit = () => {
    if (editSnapshot) {
      setActivePlayers((current: any) => ({
        ...current,
        [index]: editSnapshot.activePlayers,
      }));
      setPlayerScores((current: any) => ({
        ...current,
        [index]: editSnapshot.playerScores,
      }));
    }
    setEditingSaved(false);
    setEditSnapshot(null);
    setPointDraft(null);
    setPointsChanged(false);
  };

  const renderSaveButton = (
    saveMode: 'both' | 'team1' | 'team2' | 'remaining',
    label: string,
  ) => (
    <SaveMatchButton
      key={saveMode}
      index={index}
      match={match}
      weekInScores={weekInScores}
      blockNumber={blockNumber}
      selectedLeague={selectedLeague}
      gamesPerWeek={gamesPerWeek}
      playersPerGame={playersPerGame}
      blindScore={blindScore}
      activePlayers={activePlayers}
      playerScores={playerScores}
      savedMatches={savedMatches}
      setPlayerScores={setPlayerScores}
      setScores={setScores}
      setSavedMatches={setSavedMatches}
      isSaving={isSaving}
      isSavingScores={isSavingScores}
      setSavingMatchIndex={setSavingMatchIndex}
      savingMatchButtonKey={savingMatchButtonKey}
      setSavingMatchButtonKey={setSavingMatchButtonKey}
      editingSaved={editingSaved}
      hasUnsavedChanges={hasUnsavedChanges}
      onSaved={() => {
        setEditingSaved(false);
        setEditSnapshot(null);
        setPointDraft(null);
        setPointsChanged(false);
        setActivePlayers((current: any) => {
          const existing = current[index];
          if (!existing) return current;
          const next = { ...existing };
          delete next.team1EditingSaved;
          delete next.team2EditingSaved;
          return { ...current, [index]: next };
        });
      }}
      pointTotals={
        pointsChanged
          ? {
            team1: Number(pointDraft?.team1 ?? pointSummary.team1.total),
            team2: Number(pointDraft?.team2 ?? pointSummary.team2.total),
          }
          : undefined
      }
      scorePointTotals={{
        team1: pointSummary.team1.total,
        team2: pointSummary.team2.total,
      }}
      scorePlayerPoints={individualPlayerPoints}
      saveMode={saveMode}
      label={label}
    />
  );

  const hasPartialDraft = savedDraftSides.length === 1;
  const draftSavedSide = savedDraftSides[0];
  const draftPendingSide = draftSavedSide === 'team1' ? 'team2' : 'team1';
  const draftStatusLabel = hasPartialDraft
    ? `Draft — ${match[draftSavedSide]?.name} saved; ${match[draftPendingSide]?.name} pending`
    : Object.keys(match.scoreState?.draftTeams ?? {}).length
      ? 'Draft — no teams saved'
      : null;
  const hasBlindOpponent = [team1, team2].some(
    (team) =>
      String(team?.name ?? '')
        .trim()
        .toLowerCase() === 'blind',
  );
  const revertableSides: Array<'team1' | 'team2'> = (
    match.hasScore ? (['team1', 'team2'] as const) : savedDraftSides
  ).filter(
    (side) =>
      String(match[side]?.name ?? '')
        .trim()
        .toLowerCase() !== 'blind',
  );

  const revertTeam = async (side: 'team1' | 'team2') => {
    if (!selectedLeague || blockNumber == null) return;
    const buttonKey = `${index}:revert:${side}`;
    setSavingMatchIndex(index);
    setSavingMatchButtonKey(buttonKey);
    try {
      const reverted = await revertSavedTeamToDraft({
        match,
        side,
        leagueId: selectedLeague,
        gamesPerWeek,
        teamPoints: {
          team1: pointSummary.team1.total,
          team2: pointSummary.team2.total,
        },
        playerPoints: individualPlayerPoints,
      });
      if (!reverted) return;
      const refreshed = await getAllMatchesDataByWeekAndBlock(
        match.week_number,
        match.block_id,
        selectedLeague,
      );
      const refreshedMatch = refreshed.find(
        (item) => String(item.match_id) === String(match.match_id),
      );
      if (refreshedMatch) {
        setScores((current: any[]) =>
          current.map((item) =>
            String(item.match_id) === String(match.match_id)
              ? refreshedMatch
              : item,
          ),
        );
      }
      setSavedMatches((current: number[]) =>
        current.filter((savedIndex) => savedIndex !== index),
      );
      setEditingSaved(false);
      setEditSnapshot(null);
      setPointDraft(null);
      setPointsChanged(false);
      setRevertConfirmSide(null);
    } finally {
      setSavingMatchIndex(null);
      setSavingMatchButtonKey(null);
    }
  };

  return (
    <AccordionItem
      value={`match-${index}`}
      className="scroll-mt-6 border rounded-lg"
    >
      <div ref={matchPanelRef}>
        <Card>
          <AccordionTrigger
            disabled={isSavingScores}
            onClick={(event) => {
              if (event.currentTarget.getAttribute('data-state') === 'closed') {
                window.setTimeout(
                  () =>
                    matchPanelRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    }),
                  80,
                );
              }
            }}
            className="px-6 py-4 hover:no-underline"
          >
            <div className="flex items-center justify-between w-full pr-4">
              <div className="flex items-center gap-4">
                <span className="font-bold">{team1.name}</span>
                <span className="text-muted-foreground">vs</span>
                <span className="font-bold">{team2.name}</span>
              </div>
              <Badge
                variant="outline"
                className={`ml-4 shrink-0 ${
                  match.hasScore && isMatchComplete
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                    : hasPartialDraft
                      ? 'border-violet-400/40 bg-violet-500/10 text-violet-200'
                      : isMatchComplete
                        ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                        : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                {draftStatusLabel ??
                  (match.hasScore && isMatchComplete
                    ? 'Complete'
                    : isMatchComplete
                      ? 'Ready to save'
                      : `Incomplete · ${scoreProgress.entered}/${scoreProgress.total} games`)}
              </Badge>
            </div>
          </AccordionTrigger>

          <AccordionContent>
            <CardContent className="pt-4 space-y-6">
              <div className="grid min-w-0 grid-cols-1 gap-6 min-[1800px]:grid-cols-2">
                <ScoreTeamSection
                  matchIndex={index}
                  teamNumber={1}
                  team={team1}
                  gamesPerWeek={gamesPerWeek}
                  playersPerGame={playersPerGame}
                  blindScore={blindScore}
                  scores={scores}
                  activePlayers={activePlayers}
                  selectedPlayerDropdown={selectedPlayerDropdown}
                  playerScores={playerScores}
                  setActivePlayers={setActivePlayers}
                  setSelectedPlayerDropdown={setSelectedPlayerDropdown}
                  setPlayerScores={setPlayerScores}
                  onAddPlayer={onAddPlayer}
                  teamPoints={pointSummary.team1}
                  setupConfig={setupConfig}
                  handicapSettings={handicapSettings}
                  disabled={isSavingScores}
                  editingSaved={editingSaved}
                  winningGames={individualGameWinners.team1}
                  playerPoints={individualPlayerPoints.team1}
                />

                <ScoreTeamSection
                  matchIndex={index}
                  teamNumber={2}
                  team={team2}
                  gamesPerWeek={gamesPerWeek}
                  playersPerGame={playersPerGame}
                  blindScore={blindScore}
                  scores={scores}
                  activePlayers={activePlayers}
                  selectedPlayerDropdown={selectedPlayerDropdown}
                  playerScores={playerScores}
                  setActivePlayers={setActivePlayers}
                  setSelectedPlayerDropdown={setSelectedPlayerDropdown}
                  setPlayerScores={setPlayerScores}
                  onAddPlayer={onAddPlayer}
                  teamPoints={pointSummary.team2}
                  setupConfig={setupConfig}
                  handicapSettings={handicapSettings}
                  disabled={isSavingScores}
                  editingSaved={editingSaved}
                  winningGames={individualGameWinners.team2}
                  playerPoints={individualPlayerPoints.team2}
                />
              </div>

              <div className="flex justify-end pt-4 border-t">
                {match.hasScore && !editingSaved && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPointDraft({
                        team1: formatPoints(pointSummary.team1.total),
                        team2: formatPoints(pointSummary.team2.total),
                      });
                      setPointsChanged(false);
                      setEditSnapshot({
                        activePlayers: JSON.parse(
                          JSON.stringify(
                            activePlayers?.[index] ?? { team1: [], team2: [] },
                          ),
                        ),
                        playerScores: JSON.parse(
                          JSON.stringify(
                            playerScores?.[index] ?? { team1: {}, team2: {} },
                          ),
                        ),
                        team1Points: formatPoints(pointSummary.team1.total),
                        team2Points: formatPoints(pointSummary.team2.total),
                      });
                      setEditingSaved(true);
                      setActivePlayers((current: any) => {
                        const existing = current[index] ?? {
                          team1: [],
                          team2: [],
                        };
                        return {
                          ...current,
                          [index]: {
                            ...existing,
                            team1EditingSaved: true,
                            team2EditingSaved: true,
                          },
                        };
                      });
                    }}
                    disabled={isSavingScores}
                  >
                    Edit scores
                  </Button>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  {match.hasScore ? (
                    renderSaveButton('both', 'Save Changes')
                  ) : editingSaved ? (
                    renderSaveButton('both', 'Save Changes')
                  ) : hasPartialDraft ? (
                    <>
                      {savedDraftSides.includes('team1') &&
                        renderSaveButton(
                          'team1',
                          `Update ${team1.name} Points`,
                        )}
                      {savedDraftSides.includes('team2') &&
                        renderSaveButton(
                          'team2',
                          `Update ${team2.name} Points`,
                        )}
                      {renderSaveButton(
                        'remaining',
                        `Save ${match[draftPendingSide]?.name}`,
                      )}
                      {renderSaveButton('both', 'Save Both Teams')}
                    </>
                  ) : hasBlindOpponent ? (
                    renderSaveButton('both', 'Save Match Scores')
                  ) : (
                    <>
                      {renderSaveButton('both', 'Save Both Teams')}
                      {renderSaveButton('team1', `Save ${team1.name} Only`)}
                      {renderSaveButton('team2', `Save ${team2.name} Only`)}
                    </>
                  )}
                </div>
                {editingSaved && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSavingScores}
                    onClick={cancelSavedEdit}
                  >
                    Cancel
                  </Button>
                )}
              </div>
              {revertableSides.length > 0 && !editingSaved && (
                <div className="flex flex-wrap justify-end gap-2">
                  {revertableSides.map((side) => {
                    const buttonKey = `${index}:revert:${side}`;
                    const isThisButtonSaving =
                      savingMatchButtonKey === buttonKey;
                    return (
                      <Button
                        key={side}
                        type="button"
                        variant="outline"
                        disabled={isSavingScores}
                        onClick={() => setRevertConfirmSide(side)}
                      >
                        {isThisButtonSaving ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Reverting…
                          </>
                        ) : (
                          `Revert ${match[side].name} to Draft`
                        )}
                      </Button>
                    );
                  })}
                </div>
              )}
              {revertConfirmSide && (
                <AlertDialog
                  open={Boolean(revertConfirmSide)}
                  onOpenChange={(open) => {
                    if (!isSavingScores && !open) setRevertConfirmSide(null);
                  }}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Revert {match[revertConfirmSide].name} to draft?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This removes this team’s official scores from standings
                        and player history, but keeps the entered scores as a
                        draft. The other team’s saved scores remain official.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={isSavingScores}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        disabled={isSavingScores}
                        onClick={(event) => {
                          event.preventDefault();
                          void revertTeam(revertConfirmSide);
                        }}
                      >
                        {savingMatchButtonKey ===
                        `${index}:revert:${revertConfirmSide}`
                          ? 'Reverting…'
                          : 'Revert to Draft'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <PointsSummary
                result={pointSummary}
                source={
                  match.points_source === 'manual'
                    ? 'manual'
                    : match.points_source === 'recap'
                      ? 'recap'
                      : 'system'
                }
                editable={!match.hasScore || editingSaved}
                onTotalChange={(side, value) => {
                  setPointDraft((current) => ({
                    team1:
                      current?.team1 ?? formatPoints(pointSummary.team1.total),
                    team2:
                      current?.team2 ?? formatPoints(pointSummary.team2.total),
                    [side]: value,
                  }));
                  setPointsChanged(true);
                }}
                pointValues={pointDraft}
                disabled={isSavingScores}
              />
            </CardContent>
          </AccordionContent>
        </Card>
      </div>
    </AccordionItem>
  );
}
