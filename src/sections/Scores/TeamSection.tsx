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
  disabled: boolean;
  editingSaved: boolean;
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
  disabled,
  editingSaved,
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
        <h3 className="font-bold">{team.name}</h3>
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
                disabled={disabled}
              />
            )}

            {team && (team.hasScore || activeTeamPlayers.length > 0) ? (
              <>
                <p className="text-xs text-muted-foreground">
                  Drag the grip to set this team's head-to-head order. Matching
                  row positions play each other; points recalculate automatically.
                  Once all scores are entered, automatic order is highest handicap
                  first. Ties use returning players' prior average and new
                  players' average from this session, lowest first.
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
                  disabled={disabled}
                  editingSaved={editingSaved}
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
