import { FormEvent } from 'react';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/select';
import { formatAverage } from '../../functions/formatAverage';
import { Loader2 } from 'lucide-react';

type AddScorePlayerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamName: string;
  allowSubstitutes: boolean;
  playerName: string;
  setPlayerName: (value: string) => void;
  playerType: 'regular' | 'substitute';
  setPlayerType: (value: 'regular' | 'substitute') => void;
  gender: string;
  setGender: (value: string) => void;
  saving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function AddScorePlayerDialog({
  open,
  onOpenChange,
  teamName,
  allowSubstitutes,
  playerName,
  setPlayerName,
  playerType,
  setPlayerType,
  gender,
  setGender,
  saving,
  onSubmit,
}: AddScorePlayerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent
        className="max-w-auto max-h-[90vh] overflow-hidden rounded-md border top-[25%] md:top-[20%] left-auto md:left-[35%]"
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Add player to {teamName}</DialogTitle>
          <DialogDescription className="text-slate-400">
            The player will be added to this league’s Players roster and then
            appear in this match’s player list.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="score-player-type">Player Type</Label>
            <Select
              value={playerType}
              onValueChange={(value) =>
                setPlayerType(value as 'regular' | 'substitute')
              }
            >
              <SelectTrigger id="score-player-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="regular">Regular</SelectItem>
                <SelectItem value="substitute" disabled={!allowSubstitutes}>
                  Substitute
                  {allowSubstitutes ? '' : ' (disabled in League Setup)'}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="score-player-average">Bowling average</Label>
              <div
                id="score-player-average"
                className="rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-300"
              >
                {formatAverage(0)}{' '}
                <span className="ml-2 text-xs text-slate-500">Read only</span>
              </div>
              <p className="text-xs text-slate-500">
                Starts at 0. Calculated from saved Scores: total pins divided by
                recorded games, rounded to a whole pin.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="score-player-gender">Gender</Label>
              <Select
                value={gender || 'unspecified'}
                onValueChange={(value) =>
                  setGender(value === 'unspecified' ? '' : value)
                }
              >
                <SelectTrigger id="score-player-gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unspecified">Not set</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="score-player-name">Player Name</Label>
            <Input
              id="score-player-name"
              value={playerName}
              onChange={(event) =>
                setPlayerName(event.target.value.toLocaleUpperCase())
              }
              required
              maxLength={100}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              type="submit"
              disabled={saving || !playerName.trim()}
              className="bg-violet-600 text-white hover:bg-violet-500"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding…
                </>
              ) : (
                'Add Player'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
