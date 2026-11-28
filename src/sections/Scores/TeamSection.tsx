import ScoreTable from './Table';
import BlindTeamTable from './BlindTeamTable';
import ScorePlayerSelector from './PlayerSelector';
import { handleGetActivePlayersForTeam } from '../../functions/scores';
import type { HandicapSetting } from '../../utils/interfaces';

type ScoreTeamSectionProps = {
  matchIndex: number;
  teamNumber: 1 | 2;
  team: any;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  scores: any[];
  activePlayers: any;
  selectedPlayerDropdown: any;
  playerScores: any;
  setActivePlayers: any;
  setSelectedPlayerDropdown: any;
  setPlayerScores: any;
  onAddPlayer: (team: any) => void;
  teamPoints: { gamePoints: number[]; total: number };
  setupConfig: Record<string, unknown>;
  handicapSettings: HandicapSetting[];
  winningGames: Record<string, boolean[]>;
  playerPoints: Record<string, number>;
};

export default function ScoreTeamSection({
  matchIndex,
  teamNumber,
  team,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  scores,
  activePlayers,
  selectedPlayerDropdown,
  playerScores,
  setActivePlayers,
  setSelectedPlayerDropdown,
  setPlayerScores,
  onAddPlayer,
  teamPoints,
  setupConfig,
  handicapSettings,
  winningGames,
  playerPoints,
}: ScoreTeamSectionProps) {
  const activeTeamPlayers = handleGetActivePlayersForTeam(
    matchIndex,
    teamNumber,
    team,
    activePlayers,
  );

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between">
        <h3>{team.name}</h3>
      </div>

      {String(team.name ?? '')
        .trim()
        .toLowerCase() === 'blind' ? (
        <BlindTeamTable
          matchIndex={matchIndex}
          teamNumber={teamNumber}
          gamesPerWeek={gamesPerWeek}
          playersPerGame={playersPerGame}
          blindScore={blindScore}
          scores={scores}
          teamPoints={teamPoints}
        />
      ) : (
        <>
          {!team.scoreEntered && (
            <ScorePlayerSelector
              matchIndex={matchIndex}
              teamNumber={teamNumber}
              team={team}
              activePlayers={activePlayers}
              selectedPlayerDropdown={selectedPlayerDropdown}
              playersPerGame={playersPerGame}
              setActivePlayers={setActivePlayers}
              setSelectedPlayerDropdown={setSelectedPlayerDropdown}
              onAddPlayer={onAddPlayer}
            />
          )}

          {team && (team.hasScore || activeTeamPlayers.length > 0) ? (
            <>
              <p className="text-xs text-muted-foreground">
                Lineup: highest handicap first; tied handicaps use the higher
                average. New players are ranked after scores are saved.
              </p>
              <ScoreTable
                matchIndex={matchIndex}
                teamNumber={teamNumber}
                team={team}
                gamesPerWeek={gamesPerWeek}
                activePlayers={activePlayers}
                playerScores={playerScores}
                setActivePlayers={setActivePlayers}
                setPlayerScores={setPlayerScores}
                setSelectedPlayerDropdown={setSelectedPlayerDropdown}
                teamPoints={teamPoints}
                setupConfig={setupConfig}
                handicapSettings={handicapSettings}
                winningGames={winningGames}
                playerPoints={playerPoints}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {team && team.players.length > 0
                ? 'No players added yet. Select players from the dropdown above.'
                : 'No players in this team'}
            </p>
          )}
        </>
      )}
    </div>
  );
}
