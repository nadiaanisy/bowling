import { Input } from '../../components/input';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/table';
import {
  calculatePlayerTotal,
  calculatePlayerTotalHdc,
  calculateTeamColumnTotals,
  handleGetActivePlayersForTeam,
  handleHdcChange,
  handleRemovePlayerFromMatch,
  handleScoreChange,
  getScoreHandicapFromAverage,
  sortPlayersByLineupRank,
} from '../../functions/scores';
import type { HandicapSetting } from '../../utils/interfaces';
import { Button } from '../../components/button';
import { Trash2 } from 'lucide-react';

type ScoreTableProps = {
  matchIndex: number;
  teamNumber: 1 | 2;
  team: any;
  gamesPerWeek: number;
  activePlayers: any;
  playerScores: any;
  setActivePlayers: any;
  setPlayerScores: any;
  setSelectedPlayerDropdown: any;
  teamPoints: { gamePoints: number[]; total: number };
  setupConfig: Record<string, unknown>;
  handicapSettings: HandicapSetting[];
  winningGames: Record<string, boolean[]>;
  playerPoints: Record<string, number>;
};

export default function ScoreTable({
  matchIndex,
  teamNumber,
  team,
  gamesPerWeek,
  activePlayers,
  playerScores,
  setActivePlayers,
  setPlayerScores,
  setSelectedPlayerDropdown,
  teamPoints,
  setupConfig,
  handicapSettings,
  winningGames,
  playerPoints,
}: ScoreTableProps) {
  const isSaved = Boolean(team?.scoreEntered);

  const activeTeamPlayers = handleGetActivePlayersForTeam(
    matchIndex,
    teamNumber,
    team,
    activePlayers,
  );

  const players = sortPlayersByLineupRank(
    isSaved ? team?.players || [] : activeTeamPlayers,
  );

  const totals = calculateTeamColumnTotals(
    isSaved ? team.players : activeTeamPlayers,
    playerScores,
    matchIndex,
    teamNumber,
    gamesPerWeek,
  );

  return (
    <Table className="text-xs [&_th]:px-1 [&_td]:px-1">
      <TableHeader>
        <TableRow>
          <TableHead>Lineup</TableHead>
          <TableHead>HDC</TableHead>
          <TableHead>Player</TableHead>
          {Array.from({ length: gamesPerWeek }, (_, i) => (
            <TableHead key={i}>{i + 1}</TableHead>
          ))}
          <TableHead>Scratch</TableHead>
          <TableHead>Total Hdc</TableHead>
          <TableHead>Total</TableHead>
          <TableHead>Pts</TableHead>
          <TableHead className="w-[50px]"></TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {players.map((player: any, playerIndex: number) => {
          if (isSaved) {
            return (
              <TableRow key={player.id}>
                <TableCell className="text-muted-foreground">
                  {playerIndex + 1}
                </TableCell>
                <TableCell>{player.hdc}</TableCell>
                <TableCell>{player.name}</TableCell>
                {Array.from({ length: gamesPerWeek }, (_, i) => {
                  const gameNumber = i + 1;
                  const score = player[`g${gameNumber}`];
                  return (
                    <TableCell
                      key={gameNumber}
                      className={[
                        score >= 200 ? 'text-red-500 font-semibold' : '',
                        winningGames[String(player.id)]?.[i]
                          ? 'bg-emerald-500/15 ring-1 ring-inset ring-emerald-400/70'
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {score}
                    </TableCell>
                  );
                })}
                <TableCell>{player.scratch}</TableCell>
                <TableCell>{Number(player.hdc ?? 0) * gamesPerWeek}</TableCell>
                <TableCell>{player.totalWHdc}</TableCell>
                <TableCell>{playerPoints[String(player.id)] ?? 0}</TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled
                    aria-label="Saved scores are read-only"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          }

          return (
            <TableRow key={player.id}>
              <TableCell className="text-muted-foreground">
                {playerIndex + 1}
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  min="0"
                  max={
                    String(player.gender ?? '').toLowerCase() === 'female'
                      ? Number(setupConfig.ladies_maximum ?? 0)
                      : Number(setupConfig.men_maximum ?? 0)
                  }
                  className="w-16 px-2"
                  value={
                    playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[
                      player.id
                    ]?.hdc ??
                    player.previousHdc ??
                    ''
                  }
                  onChange={(e) =>
                    handleHdcChange(
                      matchIndex,
                      teamNumber,
                      player.id,
                      e.target.value,
                      setPlayerScores,
                    )
                  }
                />
              </TableCell>
              <TableCell>{player.name}</TableCell>
              {Array.from({ length: gamesPerWeek }, (_, i) => {
                const gameNumber = i + 1;
                return (
                  <TableCell
                    key={gameNumber}
                    className={
                      winningGames[String(player.id)]?.[i]
                        ? 'bg-emerald-500/15'
                        : ''
                    }
                  >
                    <Input
                      type="number"
                      min="0"
                      max="300"
                      className={`w-16 px-2 ${Number(playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[player.id]?.[`game${gameNumber}`]) >= 200 ? 'text-red-500 font-semibold' : ''} ${winningGames[String(player.id)]?.[i] ? 'ring-2 ring-emerald-400 border-emerald-400' : ''}`}
                      value={
                        playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[
                          player.id
                        ]?.[`game${gameNumber}`] || ''
                      }
                      onChange={(e) =>
                        handleScoreChange(
                          matchIndex,
                          teamNumber,
                          player.id,
                          gameNumber,
                          e.target.value,
                          setPlayerScores,
                          (nextScores) => {
                            const enteredGames = Array.from(
                              { length: gamesPerWeek },
                              (_, gameIndex) =>
                                nextScores[`game${gameIndex + 1}`],
                            ).filter(
                              (score) =>
                                score !== '' &&
                                score !== undefined &&
                                score !== null,
                            );
                            if (!enteredGames.length) return null;
                            const hasPreviousHandicap =
                              player.previousHdc !== null &&
                              player.previousHdc !== undefined;
                            const scratch =
                              Number(player.historyScratch ?? 0) +
                              enteredGames.reduce(
                                (sum, score) => sum + Number(score),
                                0,
                              );
                            const games =
                              Number(player.historyGames ?? 0) +
                              enteredGames.length;
                            const average = Math.round(scratch / games);
                            // Preserve last week's HDC for normal averages, but
                            // apply the league's low/high average boundaries.
                            if (
                              hasPreviousHandicap &&
                              average > 140 &&
                              average < 199
                            ) {
                              return null;
                            }
                            return getScoreHandicapFromAverage(
                              average,
                              player.gender,
                              handicapSettings,
                              setupConfig,
                            );
                          },
                        )
                      }
                    />
                  </TableCell>
                );
              })}
              <TableCell>
                {calculatePlayerTotal(
                  playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[
                    player.id
                  ] || {},
                  gamesPerWeek,
                )}
              </TableCell>
              <TableCell>
                {Number(
                  playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[player.id]
                    ?.hdc ??
                    player.previousHdc ??
                    0,
                ) * gamesPerWeek}
              </TableCell>
              <TableCell>
                {calculatePlayerTotalHdc(
                  {
                    ...(playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[
                      player.id
                    ] || {}),
                    hdc:
                      playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[
                        player.id
                      ]?.hdc ??
                      player.previousHdc ??
                      0,
                  },
                  gamesPerWeek,
                )}
              </TableCell>
              <TableCell>{playerPoints[String(player.id)] ?? 0}</TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    handleRemovePlayerFromMatch(
                      matchIndex,
                      teamNumber,
                      player.id,
                      activePlayers,
                      setActivePlayers,
                      playerScores,
                      setPlayerScores,
                      setSelectedPlayerDropdown,
                    )
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>

      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total Scratch Pins</TableCell>
          {Array.from({ length: gamesPerWeek }, (_, i) => {
            const gameNumber = i + 1;
            return (
              <TableCell key={gameNumber}>{totals[`g${gameNumber}`]}</TableCell>
            );
          })}
          <TableCell>
            {Array.from(
              { length: gamesPerWeek },
              (_, i) => Number(totals[`g${i + 1}`]) || 0,
            ).reduce((sum, score) => sum + score, 0)}
          </TableCell>
          <TableCell />
          <TableCell />
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell colSpan={3}>Total Hdc</TableCell>
          {Array.from({ length: gamesPerWeek }, (_, i) => (
            <TableCell key={i}>{totals.hdc}</TableCell>
          ))}
          <TableCell />
          <TableCell>{totals.hdc * gamesPerWeek}</TableCell>
          <TableCell />
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell colSpan={3}>Total Result</TableCell>
          {Array.from({ length: gamesPerWeek }, (_, i) => {
            const gameNumber = i + 1;
            return (
              <TableCell key={gameNumber}>
                {totals[`g${gameNumber}`] + totals.hdc}
              </TableCell>
            );
          })}
          <TableCell />
          <TableCell />
          <TableCell>{totals.total}</TableCell>
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell colSpan={3}>Total Points</TableCell>
          {Array.from({ length: gamesPerWeek }, (_, i) => {
            const gameNumber = i + 1;
            return (
              <TableCell key={gameNumber}>
                {teamPoints.gamePoints[i] ?? 0}
              </TableCell>
            );
          })}
          <TableCell />
          <TableCell />
          <TableCell>{teamPoints.total}</TableCell>
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
