import { useState } from 'react';
import { UseHook } from '../../utils/hooks';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import {
  TableCell,
  TableRow
} from '../../components/table';
import { updateScheduledMatch } from '../../utils/api/update';
import type {
  Lane,
  LeagueTeam,
  MatchData
} from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import { handleDeleteMatch } from '../../functions/timetable';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../components/alert-dialog';
import { toast } from 'sonner';
import {
  Loader2,
  Pencil,
  Trash2
} from 'lucide-react';

const editMatchSelectClass =
  'block h-9 w-full box-border rounded-md border border-white/10 bg-[#0b0912] px-3 py-0 text-sm leading-none text-slate-100 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500';

interface RowProps {
  leagueId: string | null;
  match: MatchData;
  selected: boolean;
  onToggleSelect: (matchId: string | number) => void;
  deletingMatch: boolean;
  setDeletingMatch: (value: boolean) => void;
  retryTimetable: () => Promise<void>;
  blocks: Array<{ id: string | number; number: number }>;
  teams: LeagueTeam[];
  lanes: Lane[];
}

export function Row({
  leagueId,
  match,
  selected,
  onToggleSelect,
  deletingMatch,
  setDeletingMatch,
  retryTimetable,
  blocks,
  teams,
  lanes,
}: RowProps) {
  const {
    deleteDialogMatchId,
    setDeleteDialogMatchId,
    editingMatchId,
    setEditingMatchId,
    savingSessionDate,
    setSavingSessionDate,
  } = UseHook();
  const deleteDialogOpen =
    String(deleteDialogMatchId) === String(match.match_id);
  const editDateDialogOpen = String(editingMatchId) === String(match.match_id);
  const [editDraft, setEditDraft] = useState({
    block_id: String(match.block_id),
    week_number: String(match.week_number),
    scheduled_date: match.scheduled_date ?? '',
    schedule_type: match.schedule_type ?? 'regular',
    lane: match.lane,
    team1_id: String(match.team1.id),
    team2_id: String(match.team2.id),
  });

  const handleSaveDate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!leagueId || savingSessionDate) return;
    setSavingSessionDate(true);
    try {
      if (!leagueId) return;
      const saved = await updateScheduledMatch(
        match.match_id,
        leagueId,
        {
          week: match.week_number,
          team1Id: match.team1.id,
          team2Id: match.team2.id,
        },
        {
          ...editDraft,
          week_number: Number(editDraft.week_number),
          schedule_type: editDraft.schedule_type as
            'regular' | 'pre_bowl' | 'post_bowl',
        },
      );
      if (!saved) return;
      toast.success('Match updated.');
      setEditingMatchId(null);
      await retryTimetable();
    } finally {
      setSavingSessionDate(false);
    }
  };

  const handleDelete = async (event: React.MouseEvent) => {
    event.preventDefault();

    await handleDeleteMatch(
      deletingMatch,
      setDeletingMatch,
      match.match_id,
      async () => {
        setDeleteDialogMatchId(null);
        await retryTimetable();
      },
    );
  };

  return (
    <TableRow key={match.match_id}>
      {/* SELECT */}
      <TableCell className="w-10">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(match.match_id)}
          disabled={deletingMatch}
          aria-label={`Select match ${match.match_id}`}
        />
      </TableCell>

      {/* WEEK */}
      <TableCell>Week {match.week_number}</TableCell>

      {/* SESSION DATE */}
      <TableCell>{match.scheduled_date ?? '—'}</TableCell>

      {/* BOWLING ARRANGEMENT */}
      <TableCell>
        {match.schedule_type === 'pre_bowl'
          ? 'Pre-bowl'
          : match.schedule_type === 'post_bowl'
            ? 'Post-bowl'
            : 'Regular'}
      </TableCell>

      {/* LANE */}
      <TableCell>{match.lane}</TableCell>

      {/* TEAM 1 */}
      <TableCell>{match.team1.name}</TableCell>

      {/* TEAM 2 */}
      <TableCell>{match.team2.name}</TableCell>

      {/* STATUS */}
      <TableCell>
        {match.status === 'completed' ? (
          <span className="text-green-600">Completed</span>
        ) : (
          <span
            className={
              match.status === 'draft'
                ? 'text-violet-300'
                : 'text-muted-foreground'
            }
          >
            {match.status === 'draft'
              ? `Draft · ${match.scoreState?.savedSides.map((side) => match[side]?.name).join(', ')} saved`
              : 'Pending'}
          </span>
        )}
      </TableCell>

      {/* ACTION */}
      <TableCell>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Edit date for week ${match.week_number}`}
          onClick={() => {
            setEditDraft({
              block_id: String(match.block_id),
              week_number: String(match.week_number),
              scheduled_date: match.scheduled_date ?? '',
              schedule_type: match.schedule_type ?? 'regular',
              lane: match.lane,
              team1_id: String(match.team1.id),
              team2_id: String(match.team2.id),
            });
            setEditingMatchId(match.match_id);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <AlertDialog
          open={deleteDialogOpen}
          onOpenChange={(open) => {
            if (!deletingMatch) {
              setDeleteDialogMatchId(open ? match.match_id : null);
            }
          }}
        >
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={deletingMatch}
              onClick={() => setDeleteDialogMatchId(match.match_id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>

          <AlertDialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete this match and related data?
              </AlertDialogTitle>

              <AlertDialogDescription>
                This permanently removes this scheduled match and its saved
                scores. Player averages and handicaps will be recalculated from
                their remaining scores.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="max-h-[45vh] space-y-3 overflow-y-auto rounded-md border border-white/10 p-3 text-sm">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div>
                  <span className="text-muted-foreground">Block</span>
                  <p>
                    {blocks.find(
                      (block) => String(block.id) === String(match.block_id),
                    )?.number ?? match.block_id}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Week</span>
                  <p>{match.week_number}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Date</span>
                  <p>{match.scheduled_date ?? '—'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Lane</span>
                  <p>{match.lane}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Arrangement</span>
                  <p>{match.schedule_type ?? 'regular'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Score status</span>
                  <p>{match.status}</p>
                </div>
              </div>
              {([match.team1, match.team2] as const).map((team, sideIndex) => {
                const side = sideIndex === 0 ? 'team1' : 'team2';
                const draftRows = match.scoreState?.draftTeams?.[side] ?? [];
                const savedLeaguePoints =
                  match.scoreState?.savedPoints?.[side] ??
                  match.recap_points?.[side];
                const players = team.players.length
                  ? team.players
                  : draftRows.map((row: any) => ({
                    id: row.player_id,
                    name: `Player ${row.player_id}`,
                    hdc: row.hdc,
                    scratch: Object.values(row.games ?? {}).reduce(
                      (sum: number, score: any) => sum + (Number(score) || 0),
                      0,
                    ),
                    totalWHdc:
                        Object.values(row.games ?? {}).length *
                        (Number(row.hdc) || 0),
                    ...Object.fromEntries(
                      Object.entries(row.games ?? {}).map(([key, score]) => [
                        key.replace(/^game/, 'g'),
                        score,
                      ]),
                    ),
                  }));
                return (
                  <section
                    key={side}
                    className="rounded border border-white/10 p-2"
                  >
                    <h4 className="mb-2 font-semibold">
                      {team.name} · {players.length} player(s)
                    </h4>
                    {players.length ? (
                      <div className="space-y-1">
                        {players.map((player: any) => (
                          <p key={player.id} className="text-slate-300">
                            {player.name}:{' '}
                            {Object.keys(player)
                              .filter((key) => /^g\d+$/.test(key))
                              .sort(
                                (left, right) =>
                                  Number(left.slice(1)) -
                                  Number(right.slice(1)),
                              )
                              .map((key) => player[key] ?? '—')
                              .join(' / ')}{' '}
                            · Scratch {player.scratch ?? '—'} · HDC{' '}
                            {player.hdc ?? 0} · Total {player.totalWHdc ?? '—'}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        No saved player scores.
                      </p>
                    )}
                    <p className="mt-2 text-violet-200">
                      League points:{' '}
                      {savedLeaguePoints == null
                        ? 'Calculated from saved scores'
                        : Number(savedLeaguePoints).toFixed(2)}
                    </p>
                  </section>
                );
              })}
              <p className="text-amber-200">
                Related records removed: this match’s weekly scores, per-game
                score rows, and draft score data.
              </p>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={deletingMatch}>
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                variant="destructive"
                disabled={deletingMatch}
                onClick={handleDelete}
              >
                {deletingMatch ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Dialog
          open={editDateDialogOpen}
          onOpenChange={(open) =>
            !savingSessionDate &&
            setEditingMatchId(open ? match.match_id : null)
          }
        >
          <DialogContent
            // className="max-h-[90vh] overflow-y-auto rounded-md border sm:max-w-2xl"
            className="max-w-auto max-h-[85vh] overflow-y-auto rounded-md border top-[25%] md:top-[15%] left-auto md:left-[35%]"
            onPointerDownOutside={(event) => event.preventDefault()}
            onEscapeKeyDown={(event) => {
              if (savingSessionDate) event.preventDefault();
            }}
          >
            <form
              onSubmit={(event) => void handleSaveDate(event)}
              className="space-y-5"
            >
              <DialogHeader>
                <DialogTitle>Edit scheduled match</DialogTitle>
                <DialogDescription className="text-sm leading-relaxed">
                  Update every schedule field for this match. Saving a change
                  may move it to another block or week.
                </DialogDescription>
              </DialogHeader>
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Schedule
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Block</Label>
                    <select
                      className={editMatchSelectClass}
                      value={editDraft.block_id}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          block_id: event.target.value,
                        }))
                      }
                    >
                      {blocks.map((block) => (
                        <option key={block.id} value={block.id}>
                          Block {block.number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`match-week-${match.match_id}`}>Week</Label>
                    <Input
                      id={`match-week-${match.match_id}`}
                      className="box-border h-9 min-h-9 py-0 leading-none border border-white/10 bg-[#0b0912]"
                      type="number"
                      min="1"
                      value={editDraft.week_number}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          week_number: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`match-date-${match.match_id}`}>
                      Session date
                    </Label>
                    <Input
                      id={`match-date-${match.match_id}`}
                      className="border border-white/10 bg-[#0b0912] box-border h-9 min-h-9 py-0 leading-none"
                      type="date"
                      value={editDraft.scheduled_date}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          scheduled_date: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Bowling arrangement</Label>
                    <select
                      className={editMatchSelectClass}
                      value={editDraft.schedule_type}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          schedule_type: event.target
                            .value as typeof current.schedule_type,
                        }))
                      }
                    >
                      <option value="regular">Regular session</option>
                      <option value="pre_bowl">Pre-bowl</option>
                      <option value="post_bowl">Post-bowl</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Match Setup
                </h3>
                <div className="space-y-2">
                  <Label>Lane</Label>
                  <select
                    className={editMatchSelectClass}
                    value={editDraft.lane}
                    onChange={(event) =>
                      setEditDraft((current) => ({
                        ...current,
                        lane: event.target.value,
                      }))
                    }
                  >
                    {lanes.map((lane) => (
                      <option key={lane.id} value={lane.lane}>
                        {lane.lane}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Team Assignment
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Team 1 (left)</Label>
                    <select
                      className={editMatchSelectClass}
                      value={editDraft.team1_id}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          team1_id: event.target.value,
                        }))
                      }
                    >
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Team 2 (right)</Label>
                    <select
                      className={editMatchSelectClass}
                      value={editDraft.team2_id}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          team2_id: event.target.value,
                        }))
                      }
                    >
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingMatchId(null)}
                  disabled={savingSessionDate}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingSessionDate || !editDraft.scheduled_date}
                >
                  {savingSessionDate ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    'Save Match'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </TableCell>
    </TableRow>
  );
}
