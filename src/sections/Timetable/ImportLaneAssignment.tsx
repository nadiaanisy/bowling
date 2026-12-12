import { useMemo } from 'react';
import type { LaneAssignmentMatch } from '../../utils/type';
import { UseHook } from '../../utils/hooks';
import { addImportedScheduleMatches } from '../../utils/api/add';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import type {
  LeagueBlock,
  LeagueTeam,
  MatchData,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/select';
import {
  getUsedScheduleResources,
  getWeekForScheduleDate,
} from '../../functions/timetable';
import {
  parseLaneAssignmentPdf,
  resolveScheduleTeamId,
} from '../../functions/timetableImport';
import {
  TIMETABLE_INITIAL_IMPORT_STATE,
  TIMETABLE_SCHEDULE_TYPES,
} from '../../utils/constants/timetable';
import { toast } from 'sonner';
import {
FileUp,
Loader2
} from 'lucide-react';

type Props = {
  leagueId: string | null;
  blocks: LeagueBlock[];
  currentBlockId: number | null;
  teams: LeagueTeam[];
  lanes: Array<{ id: string | number; lane: string }>;
  matches: Record<string, MatchData[]>;
  commencementDate: string;
  maxWeeksPerBlock: number | null;
  setupConfig: Record<string, unknown>;
  retryTimetable: () => void;
};

const setMappedTeam = (
  match: LaneAssignmentMatch,
  side: 'team1Id' | 'team2Id',
  id: string,
) => ({ ...match, [side]: id });

export function ImportLaneAssignment({
  leagueId,
  blocks,
  currentBlockId,
  teams,
  lanes,
  matches,
  commencementDate,
  maxWeeksPerBlock,
  setupConfig,
  retryTimetable,
}: Props) {
  const { timetableImportState: state, setTimetableImportState: setState } =
    UseHook();
  const block = blocks.find((item) => String(item.id) === state.blockId);
  const blockMatches = useMemo(
    () => matches[`block${state.blockId}`] ?? [],
    [matches, state.blockId],
  );
  const existing = useMemo(
    () => getUsedScheduleResources(blockMatches, Number(state.weekNumber)),
    [blockMatches, state.weekNumber],
  );
  const validationError = useMemo(() => {
    if (!state.matches.length) return 'Choose a lane-assignment PDF first.';
    if (!state.blockId) return 'Select a block.';
    if (
      !state.sessionDate ||
      Number.isNaN(Date.parse(`${state.sessionDate}T00:00:00Z`))
    )
      return 'Choose a valid session date.';
    const weekNumber = Number(state.weekNumber);
    if (
      !Number.isSafeInteger(weekNumber) ||
      weekNumber < 1 ||
      (maxWeeksPerBlock && weekNumber > maxWeeksPerBlock)
    )
      return `Enter a week from 1${maxWeeksPerBlock ? ` to ${maxWeeksPerBlock}` : ' onward'}.`;
    const allIds = state.matches.flatMap((match) => [
      match.team1Id,
      match.team2Id,
    ]);
    if (allIds.some((id) => !id))
      return 'Map every PDF team to an active team in this league.';
    if (new Set(allIds).size !== allIds.length)
      return 'A team appears more than once in the imported schedule.';
    if (
      state.matches.some(
        (match) => !lanes.some((lane) => String(lane.id) === match.lane),
      )
    )
      return 'The PDF contains lane pairs outside League Setup.';
    const teamConflict = state.matches.some((match) =>
      [match.team1Id, match.team2Id].some((id) => existing.teams.includes(id)),
    );
    if (teamConflict)
      return 'A team already has a match in this block and week.';
    if (state.matches.some((match) => existing.lanes.includes(match.lane)))
      return 'A lane pair is already used in this block and week.';
    if (
      state.scheduleType === 'pre_bowl' &&
      setupConfig.allow_pre_bowl !== true
    )
      return 'Pre-bowling is disabled in League Setup.';
    if (
      state.scheduleType === 'post_bowl' &&
      setupConfig.allow_post_bowl !== true
    )
      return 'Post-bowling is disabled in League Setup.';
    if (
      state.scheduleType === 'post_bowl' &&
      setupConfig.block_post_bowl_final === true &&
      maxWeeksPerBlock === weekNumber
    )
      return 'Post-bowling is blocked in the final week by League Setup.';
    return '';
  }, [state, lanes, existing, maxWeeksPerBlock, setupConfig]);

  const update = (values: Partial<typeof state>) =>
    setState((current) => ({ ...current, ...values }));
  const setBlock = (value: string) => {
    const selected = blocks.find((item) => String(item.id) === value);
    const nextMatches = matches[`block${value}`] ?? [];
    const week = state.sessionDate
      ? getWeekForScheduleDate(
          state.sessionDate,
          nextMatches,
          commencementDate,
          selected?.number ?? null,
          maxWeeksPerBlock,
        )
      : 1;
    update({ blockId: value, weekNumber: String(week) });
  };
  const setDate = (value: string) => {
    const week = getWeekForScheduleDate(
      value,
      blockMatches,
      commencementDate,
      block?.number ?? null,
      maxWeeksPerBlock,
    );
    update({ sessionDate: value, weekNumber: String(week) });
  };

  const open = () =>
    update({
      ...TIMETABLE_INITIAL_IMPORT_STATE,
      open: true,
      blockId: currentBlockId
        ? String(currentBlockId)
        : blocks[0]
          ? String(blocks[0].id)
          : '',
    });
  const readFile = async (file?: File) => {
    if (!file) return;
    update({ fileName: file.name, isReading: true, error: '', matches: [] });
    try {
      const setupYear = commencementDate
        ? Number(commencementDate.slice(0, 4))
        : undefined;
      const parsed = await parseLaneAssignmentPdf(file, setupYear);
      const selectedBlockId =
        state.blockId ||
        (currentBlockId ? String(currentBlockId) : String(blocks[0]?.id ?? ''));
      const selectedBlock = blocks.find(
        (item) => String(item.id) === selectedBlockId,
      );
      const resolved = parsed.matches.map((match) => ({
        ...match,
        team1Id: resolveScheduleTeamId(match.team1Name, teams),
        team2Id: resolveScheduleTeamId(match.team2Name, teams),
      }));
      const weekNumber = getWeekForScheduleDate(
        parsed.sessionDate,
        matches[`block${selectedBlockId}`] ?? [],
        commencementDate,
        selectedBlock?.number ?? null,
        maxWeeksPerBlock,
      );
      update({
        fileName: file.name,
        sessionDate: parsed.sessionDate,
        weekNumber: String(weekNumber),
        blockId: selectedBlockId,
        matches: resolved,
        isReading: false,
      });
    } catch (error) {
      update({
        isReading: false,
        error:
          error instanceof Error ? error.message : 'Unable to read this PDF.',
      });
    }
  };

  const save = async () => {
    if (!leagueId || validationError) return;
    update({ isSaving: true, error: '' });
    const saved = await addImportedScheduleMatches(
      leagueId,
      state.blockId,
      Number(state.weekNumber),
      state.sessionDate,
      state.scheduleType,
      state.matches,
    );
    if (saved) {
      toast.success(
        `${state.matches.length} matches imported into the timetable.`,
      );
      setState(TIMETABLE_INITIAL_IMPORT_STATE);
      retryTimetable();
    } else {
      update({ isSaving: false });
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="shrink-0 gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
        onClick={open}
        disabled={!leagueId || !blocks.length || !teams.length}
      >
        <FileUp className="h-4 w-4" />
        Import lane assignment
      </Button>
      <Dialog
        open={state.open}
        onOpenChange={(openState) => {
          if (!state.isSaving) update({ open: openState });
        }}
      >
        <DialogContent
          className="max-h-[80vh] overflow-x-hidden overflow-y-auto rounded-md border sm:max-w-5xl top-[6.5%] md:top-[12%] left-[4.5%] md:left-[22%]"
          onPointerDownOutside={(event) => event.preventDefault()}
          // className="top-[50%] left-[50%] grid max-h-[92vh] w-[min(96vw,1100px)] max-w-[1100px] translate-x-[-50%] translate-y-[-50%] grid-rows-[auto_1fr_auto] overflow-hidden p-0"
        >
          <DialogHeader className="border-b border-white/10 px-6 py-5 pr-12">
            <DialogTitle>Import lane assignment</DialogTitle>
            <DialogDescription>
              Upload the digital PDF, review the matches, then save them to this
              league’s timetable. Left lane is Team 1; right lane is Team 2.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 space-y-5 overflow-y-auto px-6 py-5">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-white/20 bg-white/[0.02] p-5 text-center hover:bg-white/[0.05]">
              <FileUp className="h-6 w-6" />
              <span className="font-medium">
                {state.fileName || 'Choose lane assignment PDF'}
              </span>
              <span className="text-xs text-muted-foreground">
                Digital text PDF only.
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                disabled={state.isReading || state.isSaving}
                onChange={(event) => void readFile(event.target.files?.[0])}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="order-2 space-y-2">
                <Label>Block</Label>
                <Select
                  value={state.blockId}
                  onValueChange={setBlock}
                  disabled={state.isReading || state.isSaving}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select block" />
                  </SelectTrigger>
                  <SelectContent>
                    {blocks.map((item) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        Block {item.number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="order-3 space-y-2">
                <Label>Week</Label>
                <Input
                  type="number"
                  min={1}
                  max={maxWeeksPerBlock ?? undefined}
                  step={1}
                  value={state.weekNumber}
                  onChange={(event) =>
                    update({ weekNumber: event.target.value })
                  }
                  disabled={state.isReading || state.isSaving}
                />
              </div>
              <div className="order-4 space-y-2">
                <Label>Session date</Label>
                <Input
                  type="date"
                  value={state.sessionDate}
                  onChange={(event) => setDate(event.target.value)}
                  disabled={state.isReading || state.isSaving}
                />
              </div>
              <div className="order-1 space-y-2">
                <Label>Bowling arrangement</Label>
                <Select
                  value={state.scheduleType}
                  onValueChange={(value) =>
                    update({ scheduleType: value as typeof state.scheduleType })
                  }
                  disabled={state.isReading || state.isSaving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMETABLE_SCHEDULE_TYPES.map((item) => (
                      <SelectItem
                        key={item.value}
                        value={item.value}
                        disabled={
                          item.value === 'pre_bowl'
                            ? setupConfig.allow_pre_bowl !== true
                            : item.value === 'post_bowl'
                              ? setupConfig.allow_post_bowl !== true ||
                                (setupConfig.block_post_bowl_final === true &&
                                  Number(state.weekNumber) === maxWeeksPerBlock)
                              : false
                        }
                      >
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {state.isReading && (
              <p className="text-sm text-muted-foreground">
                Reading lane assignment…
              </p>
            )}
            {state.error && (
              <p role="alert" className="text-sm text-destructive">
                {state.error}
              </p>
            )}
            {state.matches.length > 0 && (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span>{state.matches.length} matches found</span>
                  <span className="text-muted-foreground">
                    Lane pair · Team 1 (left) · Team 2 (right)
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-white/10">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead className="bg-white/[0.04]">
                      <tr>
                        <th className="p-3 text-left">Lane pair</th>
                        <th className="p-3 text-left">Team 1 · left</th>
                        <th className="p-3 text-left">Team 2 · right</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.matches.map((match, index) => (
                        <tr
                          key={`${match.lane}-${index}`}
                          className="border-t border-white/10"
                        >
                          <td className="p-3 whitespace-nowrap">
                            Lane {match.lane.replace('-', ' / ')}
                          </td>
                          {(['team1Id', 'team2Id'] as const).map((side) => (
                            <td className="p-3" key={side}>
                              <div className="mb-1 text-xs text-muted-foreground">
                                PDF:{' '}
                                {side === 'team1Id'
                                  ? match.team1Name
                                  : match.team2Name}
                              </div>
                              <Select
                                value={match[side]}
                                onValueChange={(id) =>
                                  update({
                                    matches: state.matches.map(
                                      (row, rowIndex) =>
                                        rowIndex === index
                                          ? setMappedTeam(row, side, id)
                                          : row,
                                    ),
                                  })
                                }
                                disabled={state.isSaving || state.isReading}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Map team" />
                                </SelectTrigger>
                                <SelectContent>
                                  {teams.map((team) => (
                                    <SelectItem
                                      key={team.id}
                                      value={String(team.id)}
                                    >
                                      {team.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {validationError && state.matches.length > 0 && (
              <p className="text-sm text-amber-400">{validationError}</p>
            )}
          </div>
          <DialogFooter className="border-t border-white/10 px-6 py-4">
            <Button
              variant="ghost"
              onClick={() => update({ open: false })}
              disabled={state.isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void save()}
              disabled={
                state.isReading ||
                state.isSaving ||
                Boolean(validationError) ||
                !state.matches.length
              }
            >
              {state.isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving matches…
                </>
              ) : (
                `Save ${state.matches.length} match(es)`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
