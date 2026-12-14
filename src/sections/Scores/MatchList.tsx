import ScoreMatchCard from './MatchCard';
import { Badge } from '../../components/badge';
import type { HandicapSetting } from '../../utils/interfaces';
import { Accordion } from '../../components/accordion';

type ScoresMatchListProps = {
  scores: any[];
  weekInScores: string;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  activePlayers: any;
  selectedPlayerDropdown: any;
  playerScores: any;
  savedMatches: number[];
  selectedLeague: string | number | null;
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

export default function ScoresMatchList({
  scores,
  weekInScores,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  activePlayers,
  selectedPlayerDropdown,
  playerScores,
  savedMatches,
  selectedLeague,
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
}: ScoresMatchListProps) {
  return (
    <div className="space-y-4 mt-10">
      <div className="flex items-center justify-between">
        <h2>Week {weekInScores} Matches</h2>
        <Badge variant="secondary">
          {scores.length} {scores.length === 1 ? 'Match' : 'Matches'}
        </Badge>
      </div>

      <Accordion type="single" collapsible className="space-y-4">
        {scores.map((match: any, index: number) => (
          <ScoreMatchCard
            key={index}
            match={match}
            index={index}
            gamesPerWeek={gamesPerWeek}
            playersPerGame={playersPerGame}
            blindScore={blindScore}
            scores={scores}
            activePlayers={activePlayers}
            selectedPlayerDropdown={selectedPlayerDropdown}
            playerScores={playerScores}
            savedMatches={savedMatches}
            selectedLeague={selectedLeague}
            weekInScores={weekInScores}
            blockNumber={blockNumber}
            setActivePlayers={setActivePlayers}
            setSelectedPlayerDropdown={setSelectedPlayerDropdown}
            setPlayerScores={setPlayerScores}
            setScores={setScores}
            setSavedMatches={setSavedMatches}
            onAddPlayer={onAddPlayer}
            setupConfig={setupConfig}
            handicapSettings={handicapSettings}
            savingMatchIndex={savingMatchIndex}
            setSavingMatchIndex={setSavingMatchIndex}
            savingMatchButtonKey={savingMatchButtonKey}
            setSavingMatchButtonKey={setSavingMatchButtonKey}
          />
        ))}
      </Accordion>
    </div>
  );
}
