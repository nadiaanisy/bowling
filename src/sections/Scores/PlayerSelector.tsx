import {
  handleAddPlayerToMatch,
  handleGetAvailablePlayers,
} from '../../functions/scores';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/select';
import { ADD_PLAYER_VALUE } from '../../utils/constants/scores';

type ScorePlayerSelectorProps = {
  matchIndex: number;
  teamNumber: 1 | 2;
  team: any;
  activePlayers: any;
  selectedPlayerDropdown: any;
  playersPerGame: number;
  setActivePlayers: any;
  setSelectedPlayerDropdown: any;
  onAddPlayer: (team: any) => void;
  disabled?: boolean;
};

export default function ScorePlayerSelector({
  matchIndex,
  teamNumber,
  team,
  activePlayers,
  selectedPlayerDropdown,
  playersPerGame,
  setActivePlayers,
  setSelectedPlayerDropdown,
  onAddPlayer,
  disabled = false,
}: ScorePlayerSelectorProps) {
  const availablePlayers = handleGetAvailablePlayers(
    matchIndex,
    teamNumber,
    team,
    activePlayers,
  );

  const activeCount = Array.isArray(
    activePlayers?.[matchIndex]?.[`team${teamNumber}`],
  )
    ? activePlayers[matchIndex][`team${teamNumber}`].length
    : 0;

  if (team?.scoreEntered || team?.hasScore) return null;
  const lineupFull = activeCount >= playersPerGame;

  return (
    <div className="flex gap-2">
      <Select
        disabled={disabled}
        value={selectedPlayerDropdown?.[matchIndex]?.[teamNumber] || ''}
        onValueChange={(playerId) => {
          if (playerId === ADD_PLAYER_VALUE) {
            setSelectedPlayerDropdown((current: any) => ({
              ...current,
              [matchIndex]: {
                ...(current[matchIndex] ?? {}),
                [teamNumber]: '',
              },
            }));
            // Let Radix Select finish closing before opening the Dialog portal.
            window.setTimeout(() => onAddPlayer(team), 0);
            return;
          }
          handleAddPlayerToMatch(
            matchIndex,
            teamNumber,
            playerId,
            playersPerGame,
            setActivePlayers,
            setSelectedPlayerDropdown,
          );
        }}
      >
        <SelectTrigger className="w-full">
          <SelectValue
            placeholder={lineupFull ? 'Lineup full' : 'Select player to add'}
          />
        </SelectTrigger>
        <SelectContent>
          {availablePlayers.map((player: any) => (
            <SelectItem
              key={player.id}
              value={String(player.id)}
              disabled={lineupFull}
            >
              {player.name}
            </SelectItem>
          ))}
          <SelectItem value={ADD_PLAYER_VALUE} className="text-violet-300">
            + Add player to {team.name}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
