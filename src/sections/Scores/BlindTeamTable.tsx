import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/table';

type BlindTeamTableProps = {
  matchIndex: number;
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  scores: any[];
  teamNumber: 1 | 2;
  teamPoints: { gamePoints: number[]; total: number };
};

export default function BlindTeamTable({
  matchIndex,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  scores,
  teamNumber,
  teamPoints,
}: BlindTeamTableProps) {
  const getDefaultScore = () => ({
    ...Object.fromEntries(
      Array.from({ length: gamesPerWeek }, (_, gameIndex) => [
        `game${gameIndex + 1}`,
        String(blindScore),
      ]),
    ),
    hdc: '0',
  });

  const getPlayerScores = (playerId: string) =>
    scores[matchIndex]?.[`team${teamNumber}`]?.[playerId] || getDefaultScore();

  const players = Array.from({ length: playersPerGame }, (_, i) => ({
    playerId: `blind${i + 1}`,
    playerName: `Player ${i + 1}`,
  }));

  const getGameTotal = (gameNumber: number) =>
    players.reduce(
      (total, { playerId }) =>
        total + (parseInt(getPlayerScores(playerId)[`game${gameNumber}`]) || 0),
      0,
    );

  const getPlayerScratch = (playerId: string) =>
    Array.from(
      { length: gamesPerWeek },
      (_, gameIndex) =>
        parseInt(getPlayerScores(playerId)[`game${gameIndex + 1}`]) || 0,
    ).reduce((total, score) => total + score, 0);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-center">Pos.</TableHead>
          <TableHead className="text-center">Hdc</TableHead>
          <TableHead className="text-center">Name</TableHead>
          {Array.from({ length: gamesPerWeek }, (_, i) => (
            <TableHead key={i} className="text-center">
              {i + 1}
            </TableHead>
          ))}
          <TableHead className="text-center">Scratch</TableHead>
          <TableHead className="text-center">Hdc</TableHead>
          <TableHead className="text-center">Total</TableHead>
          <TableHead className="text-center">Pts</TableHead>
          <TableHead className="text-center"></TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {players.map(({ playerId, playerName }, playerIndex) => {
          const currentScores = getPlayerScores(playerId);
          const scratch = getPlayerScratch(playerId);
          const hdc = parseInt(currentScores.hdc) || 0;

          return (
            <TableRow key={playerId} style={{ height: 48.67 }}>
              <TableCell className="text-muted-foreground text-center">
                {playerIndex + 1}
              </TableCell>
              <TableCell className="text-muted-foreground text-center">
                {hdc}
              </TableCell>
              <TableCell className="text-muted-foreground text-center">
                {playerName}
              </TableCell>
              {Array.from({ length: gamesPerWeek }, (_, gameIndex) => {
                const gameNumber = gameIndex + 1;
                return (
                  <TableCell
                    key={gameNumber}
                    className="text-muted-foreground text-center"
                  >
                    {currentScores[`game${gameNumber}`]}
                  </TableCell>
                );
              })}
              <TableCell className="text-muted-foreground text-center">
                {scratch}
              </TableCell>
              <TableCell className="text-muted-foreground text-center">
                {hdc * gamesPerWeek}
              </TableCell>
              <TableCell className="text-muted-foreground text-center">
                {scratch + hdc * gamesPerWeek}
              </TableCell>
              <TableCell className="text-muted-foreground text-center">
                0
              </TableCell>
              <TableCell />
            </TableRow>
          );
        })}
      </TableBody>

      <TableFooter>
        <TableRow className="border-t border-slate-600">
          <TableCell
            colSpan={3}
            className="text-right text-muted-foreground border-r border-slate-600"
          >
            Total Scratch Pins
          </TableCell>
          {Array.from({ length: gamesPerWeek }, (_, gameIndex) => (
            <TableCell
              key={gameIndex}
              className="text-muted-foreground text-center"
            >
              {getGameTotal(gameIndex + 1)}
            </TableCell>
          ))}
          <TableCell className="text-muted-foreground text-center">
            {players.reduce(
              (total, { playerId }) => total + getPlayerScratch(playerId),
              0,
            )}
          </TableCell>
          <TableCell />
          <TableCell />
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell
            colSpan={3}
            className="text-right text-muted-foreground border-r border-slate-600"
          >
            Total Handicap
          </TableCell>
          {Array.from({ length: gamesPerWeek }, (_, i) => (
            <TableCell key={i} className="text-muted-foreground text-center">
              0
            </TableCell>
          ))}
          <TableCell />
          <TableCell className="text-muted-foreground text-center">0</TableCell>
          <TableCell />
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell
            colSpan={3}
            className="text-right text-muted-foreground border-r border-slate-600"
          >
            Total Result
          </TableCell>
          {Array.from({ length: gamesPerWeek }, (_, gameIndex) => (
            <TableCell
              key={gameIndex}
              className="text-muted-foreground text-center"
            >
              {getGameTotal(gameIndex + 1)}
            </TableCell>
          ))}
          <TableCell />
          <TableCell />
          <TableCell className="text-muted-foreground text-center">
            {players.reduce(
              (total, { playerId }) => total + getPlayerScratch(playerId),
              0,
            )}
          </TableCell>
          <TableCell />
          <TableCell />
        </TableRow>

        <TableRow>
          <TableCell
            colSpan={3}
            className="text-right text-muted-foreground border-r border-slate-600"
          >
            Total Points
          </TableCell>
          {Array.from({ length: gamesPerWeek }, (_, gameIndex) => (
            <TableCell
              key={gameIndex}
              className="text-muted-foreground text-center"
            >
              {teamPoints.gamePoints[gameIndex] ?? 0}
            </TableCell>
          ))}
          <TableCell />
          <TableCell />
          <TableCell className="text-muted-foreground text-center">
            {teamPoints.total}
          </TableCell>
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
