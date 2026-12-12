import { useScoreTableDragState } from '../../utils/hooks';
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
  getScoringOrderPlayers,
  handleGetActivePlayersForTeam,
  handleHdcChange,
  handleRemovePlayerFromMatch,
  handleScoreChange,
  reorderMatchLineup,
} from '../../functions/scores';
import { getScoreHandicapFromAverage } from '../../functions/scores';
import { replaceMatchPlayer } from '../../functions/scores';
import type { HandicapSetting } from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/select';
import { formatPoints } from '../../functions/formatPoints';
import {
GripVertical,
Trash2
} from 'lucide-react';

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
  disabled?: boolean;
  editingSaved?: boolean;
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
  disabled = false,
  editingSaved = false,
}: ScoreTableProps) {
  const { draggedPlayerId, setDraggedPlayerId } = useScoreTableDragState();
  const isSaved = Boolean(team?.scoreEntered) && !editingSaved;

  const activeTeamPlayers = handleGetActivePlayersForTeam(
    matchIndex,
    teamNumber,
    team,
    activePlayers,
  );

  const players = getScoringOrderPlayers({
    match: { [`team${teamNumber}`]: team } as any,
    matchIndex,
    teamNumber,
    activePlayers,
    playerScores,
    gamesPerWeek,
  });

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
            const savedScore =
              playerScores?.[matchIndex]?.[`team${teamNumber}`]?.[player.id] ??
              {};
            const savedGames = Array.from({ length: gamesPerWeek }, (_, i) => {
              const gameNumber = i + 1;
              return (
                savedScore[`game${gameNumber}`] ??
                player[`g${gameNumber}`] ??
                player[`game${gameNumber}`] ??
                player.games?.[`g${gameNumber}`]
              );
            });
            const hasSavedGameValues = savedGames.some(
              (score) => score !== undefined && score !== null && score !== '',
            );
            const scratch = hasSavedGameValues
              ? savedGames.reduce((sum, score) => sum + (Number(score) || 0), 0)
              : Number(player.scratch ?? 0);
            const savedHdc = Number(savedScore.hdc ?? player.hdc ?? 0) || 0;
            return (
              <TableRow key={player.id}>
                <TableCell className="text-muted-foreground">
                  {playerIndex + 1}
                </TableCell>
                <TableCell>{player.hdc}</TableCell>
                <TableCell>{player.name}</TableCell>
                {Array.from({ length: gamesPerWeek }, (_, i) => {
                  const gameNumber = i + 1;
                  const score = savedGames[i];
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
                <TableCell>{scratch}</TableCell>
                <TableCell>{savedHdc * gamesPerWeek}</TableCell>
                <TableCell>{scratch + savedHdc * gamesPerWeek}</TableCell>
                <TableCell>
                  {Math.round(playerPoints[String(player.id)] ?? 0)}
                </TableCell>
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
            <TableRow
              key={player.id}
              onDragOver={(event) => {
                if (draggedPlayerId && !disabled) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedPlayerId && !disabled) {
                  const bounds = event.currentTarget.getBoundingClientRect();
                  reorderMatchLineup(
                    matchIndex,
                    teamNumber,
                    draggedPlayerId,
                    player.id,
                    setActivePlayers,
                    event.clientY > bounds.top + bounds.height / 2,
                  );
                }
                setDraggedPlayerId(null);
              }}
              className={
                draggedPlayerId === String(player.id) ? 'opacity-50' : ''
              }
            >
              <TableCell className="text-muted-foreground">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    draggable={!disabled}
                    disabled={disabled}
                    aria-label={`Drag ${player.name} to change head-to-head lineup position`}
                    title="Drag to change head-to-head position"
                    className="cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed"
                    onDragStart={(event) => {
                      setDraggedPlayerId(String(player.id));
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData(
                        'text/plain',
                        String(player.id),
                      );
                    }}
                    onDragEnd={() => setDraggedPlayerId(null)}
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>
                  {playerIndex + 1}
                </div>
              </TableCell>
              <TableCell>
                <Input
                  disabled={disabled}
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
                    player.hdc ??
                    0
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
              <TableCell>
                {editingSaved ? (
                  <Select
                    disabled={disabled}
                    value={String(player.id)}
                    onValueChange={(nextPlayerId) => {
                      const nextPlayer = (
                        team.rosterPlayers ??
                        team.players ??
                        []
                      ).find(
                        (candidate: any) =>
                          String(candidate.id) === nextPlayerId,
                      );
                      if (!nextPlayer) return;
                      replaceMatchPlayer({
                        matchIndex,
                        teamNumber,
                        playerIndex,
                        oldPlayerId: player.id,
                        newPlayer: nextPlayer,
                        gamesPerWeek,
                        setActivePlayers,
                        setPlayerScores,
                        handicapSettings,
                        setupConfig,
                      });
                    }}
                  >
                    <SelectTrigger className="h-8 min-w-24 border-0 bg-transparent px-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(team.rosterPlayers ?? team.players ?? [])
                        .filter(
                          (candidate: any) =>
                            !activeTeamPlayers.some(
                              (selected: any) =>
                                String(selected.id) === String(candidate.id) &&
                                String(selected.id) !== String(player.id),
                            ) &&
                            String(
                              candidate.status ?? 'active',
                            ).toLowerCase() !== 'inactive',
                        )
                        .map((candidate: any) => (
                          <SelectItem
                            key={candidate.id}
                            value={String(candidate.id)}
                          >
                            {candidate.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : (
                  player.name
                )}
              </TableCell>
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
                      disabled={disabled}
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
                          (nextScore) => {
                            if (
                              Number(player.historyGames ?? 0) > 0 ||
                              player.previousHdc != null
                            )
                              return null;
                            const gameValues = Array.from(
                              { length: gamesPerWeek },
                              (_, index) => nextScore[`game${index + 1}`],
                            );
                            const allGamesEntered = gameValues.every(
                              (score) =>
                                score !== '' &&
                                score !== undefined &&
                                score !== null &&
                                /^\d+$/.test(String(score)) &&
                                Number(score) <= 300,
                            );
                            if (!allGamesEntered) return null;
                            const average = Number(
                              (
                                gameValues.reduce(
                                  (sum, score) => sum + Number(score),
                                  0,
                                ) / gamesPerWeek
                              ).toFixed(2),
                            );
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
              <TableCell>
                {Math.round(playerPoints[String(player.id)] ?? 0)}
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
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
                {formatPoints(teamPoints.gamePoints[i] ?? 0)}
              </TableCell>
            );
          })}
          <TableCell />
          <TableCell />
          <TableCell>{formatPoints(teamPoints.total)}</TableCell>
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
