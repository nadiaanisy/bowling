import { useState } from 'react';
import ScoreTeamSection from './TeamSection';
import PointsSummary from './PointsSummary';
import SaveMatchButton from './SaveMatchButton';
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
import type { HandicapSetting } from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../components/accordion';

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
}: ScoreMatchCardProps) {
  const [editingSaved, setEditingSaved] = useState(false);
  const [pointDraft, setPointDraft] = useState<{
    team1: string;
    team2: string;
  } | null>(null);
  const [pointsChanged, setPointsChanged] = useState(false);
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

    const savedPlayers = team?.scoreEntered ? (team.players ?? []) : [];
    const selectedIds: Array<string | number> = team?.scoreEntered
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
      const savedPlayers = team?.scoreEntered ? (team.players ?? []) : [];
      const playerIds: Array<string | number> = team?.scoreEntered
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

  return (
    <AccordionItem value={`match-${index}`} className="border rounded-lg">
      <Card>
        <AccordionTrigger
          disabled={isSavingScores}
          className="px-6 py-4 hover:no-underline"
        >
          <div className="flex items-center justify-between w-full pr-4">
            <div className="flex items-center gap-4">
              <span>{team1.name}</span>
              <span className="text-muted-foreground">vs</span>
              <span>{team2.name}</span>
            </div>
            <Badge
              variant="outline"
              className={`ml-4 shrink-0 ${
                match.hasScore && isMatchComplete
                  ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                  : isMatchComplete
                    ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
                    : 'border-amber-400/40 bg-amber-500/10 text-amber-300'
              }`}
            >
              {match.hasScore && isMatchComplete
                ? 'Complete'
                : isMatchComplete
                  ? 'Ready to save'
                  : `Incomplete · ${scoreProgress.entered}/${scoreProgress.total} games`}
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
                      team1: String(pointSummary.team1.total),
                      team2: String(pointSummary.team2.total),
                    });
                    setPointsChanged(false);
                    setEditingSaved(true);
                  }}
                  disabled={isSavingScores}
                >
                  Edit scores
                </Button>
              )}
              <SaveMatchButton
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
                editingSaved={editingSaved}
                onSaved={() => setEditingSaved(false)}
                pointTotals={
                  pointsChanged
                    ? {
                        team1: Number(
                          pointDraft?.team1 ?? pointSummary.team1.total,
                        ),
                        team2: Number(
                          pointDraft?.team2 ?? pointSummary.team2.total,
                        ),
                      }
                    : undefined
                }
              />
            </div>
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
                  team1: current?.team1 ?? String(pointSummary.team1.total),
                  team2: current?.team2 ?? String(pointSummary.team2.total),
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
    </AccordionItem>
  );
}
