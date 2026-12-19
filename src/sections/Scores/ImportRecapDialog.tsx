import {
  useMemo,
  useState
} from 'react';
import { RecapMatchMapping } from '../../utils/type';
import {
  UseHook,
  useScoreRecapImportState
} from '../../utils/hooks';
import { addPlayerToTeam } from '../../utils/api/add';
import { getAllMatchesDataByWeekAndBlock } from '../../utils/api/get';
import { Input } from '../../components/input';
import {
  touchLeagueUpdatedAt,
  touchTeamUpdatedAt,
} from '../../utils/api/update';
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
  ADD_PLAYER_VALUE,
  ImportedLine
} from '../../utils/constants/scores';
import {
  mapRecapTeamsToMatches,
  calculateRecapPointsPreview,
  parseScoreRecapPdf,
  saveImportedRecapMatch,
  suggestRecapPlayer,
} from '../../functions/scoreRecapImport';
import {
  FileUp,
  Loader2,
  Upload
} from 'lucide-react';

type ImportRecapDialogProps = {
  selectedLeague: string | number | null;
  weekNumber: string;
  blockId: number | null;
  matches: any[];
  gamesPerWeek: number;
  playersPerGame: number;
  blindScore: number;
  setupConfig: Record<string, unknown>;
  blockLabel: number | null;
  onImported: (matches: any[]) => void;
  disabled?: boolean;
};

const nameOfTeam = (team: any) =>
  String(team?.name ?? team?.team_name ?? 'Team');
const isBlind = (name: string) => name.trim().toLowerCase() === 'blind';
const rosterName = (player: any) =>
  String(player?.name ?? player?.player_name ?? 'Player');

export default function ImportRecapDialog({
  selectedLeague,
  weekNumber,
  blockId,
  matches,
  gamesPerWeek,
  playersPerGame,
  blindScore,
  setupConfig,
  blockLabel,
  onImported,
  disabled = false,
}: ImportRecapDialogProps) {
  const { scoreImportDialogOpen: open, setScoreImportDialogOpen: setOpen } =
    UseHook();
  const {
    parsed,
    setParsed,
    fileName,
    setFileName,
    playerMap,
    setPlayerMap,
    overwriteExisting,
    setOverwriteExisting,
    pointsSource,
    setPointsSource,
    isReading,
    setIsReading,
    isSaving,
    setIsSaving,
    progress,
    setProgress,
    error,
    setError,
  } = useScoreRecapImportState();
  const [newPlayerTarget, setNewPlayerTarget] = useState<{
    lineId: string;
    teamId: string;
    name: string;
  } | null>(null);
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);
  const [addPlayerError, setAddPlayerError] = useState('');

  const mapping = useMemo(
    () =>
      parsed
        ? mapRecapTeamsToMatches(parsed.teams, matches)
        : { mapped: [], unmatchedTeams: [] },
    [parsed, matches],
  );
  const importedLines = useMemo<ImportedLine[]>(() => {
    const lines: ImportedLine[] = [];
    mapping.mapped.forEach((entry) => {
      (
        [
          ['team1', entry.team1],
          ['team2', entry.team2],
        ] as const
      ).forEach(([side, recapTeam]) => {
        if (isBlind(recapTeam.name)) return;
        recapTeam.players.forEach((line) => {
          lines.push({ line, side, matchIndex: entry.matchIndex });
        });
      });
    });
    return lines;
  }, [mapping]);
  const pointsPreview = useMemo(
    () =>
      parsed
        ? calculateRecapPointsPreview({
          entries: mapping.mapped,
          playerIdsByLine: playerMap,
          gamesPerWeek,
          config: setupConfig,
          pointsSource,
        })
        : [],
    [parsed, mapping, playerMap, gamesPerWeek, setupConfig, pointsSource],
  );

  const duplicateRosterSelections = useMemo(() => {
    const duplicates = new Set<string>();
    const values = new Map<string, number>();
    importedLines.forEach(({ line, side, matchIndex }) => {
      const selectedId = playerMap[line.lineId];
      if (!selectedId) return;
      const key = `${matchIndex}:${side}:${selectedId}`;
      values.set(key, (values.get(key) ?? 0) + 1);
    });
    values.forEach((count, key) => {
      if (count > 1) duplicates.add(key);
    });
    return duplicates;
  }, [importedLines, playerMap]);

  const mappedCount = importedLines.filter((item) =>
    Boolean(playerMap[item.line.lineId]),
  ).length;
  const playersWithoutAverage = importedLines.filter(
    ({ line, side, matchIndex }) => {
      const playerId = playerMap[line.lineId];
      if (!playerId) return false;
      const player = matches[matchIndex]?.[side]?.players?.find(
        (entry: any) => String(entry.id) === String(playerId),
      );
      return !(Number(player?.avg ?? player?.average) > 0);
    },
  ).length;
  const teamsNotMatched = mapping.unmatchedTeams;
  const existingMatches = mapping.mapped.filter(({ match }) =>
    Boolean(
      match.hasScore ||
      (match.team1?.scoreEntered && !isBlind(nameOfTeam(match.team1))) ||
      (match.team2?.scoreEntered && !isBlind(nameOfTeam(match.team2))),
    ),
  );
  const canSave = Boolean(
    parsed &&
    selectedLeague &&
    blockId &&
    mapping.mapped.length > 0 &&
    teamsNotMatched.length === 0 &&
    mappedCount === importedLines.length &&
    duplicateRosterSelections.size === 0 &&
    (existingMatches.length === 0 || overwriteExisting) &&
    !isSaving &&
    !isReading,
  );

  const addImportedPlayer = async () => {
    if (!newPlayerTarget || !selectedLeague || !blockId || !weekNumber) return;
    setIsAddingPlayer(true);
    setAddPlayerError('');
    try {
      const created = await addPlayerToTeam(
        newPlayerTarget.name,
        newPlayerTarget.teamId,
        selectedLeague,
        'regular',
      );
      if (!created) return;
      await Promise.all([
        touchTeamUpdatedAt(newPlayerTarget.teamId, selectedLeague),
        touchLeagueUpdatedAt(selectedLeague),
      ]);
      setPlayerMap((current) => ({
        ...current,
        [newPlayerTarget.lineId]: String(created.id),
      }));
      const refreshed = await getAllMatchesDataByWeekAndBlock(
        weekNumber,
        blockId,
        selectedLeague,
      );
      onImported(refreshed);
      setNewPlayerTarget(null);
    } catch (addError) {
      setAddPlayerError(
        addError instanceof Error
          ? addError.message
          : 'Unable to add this player.',
      );
    } finally {
      setIsAddingPlayer(false);
    }
  };

  const reset = () => {
    setParsed(null);
    setFileName('');
    setPlayerMap({});
    setOverwriteExisting(false);
    setPointsSource('system');
    setProgress('');
    setError('');
    setNewPlayerTarget(null);
    setAddPlayerError('');
  };

  const readFile = async (file?: File) => {
    if (!file) return;
    setIsReading(true);
    setError('');
    setProgress('');
    try {
      const result = await parseScoreRecapPdf(file);
      if (result.week && Number(result.week) !== Number(weekNumber)) {
        throw new Error(
          `This recap is Week ${result.week}; Scores is currently set to Week ${weekNumber}.`,
        );
      }
      if (gamesPerWeek !== 3) {
        throw new Error(
          'This recap format contains 3 games per player, but League Setup is not set to 3 games per week.',
        );
      }
      const teamMatches = mapRecapTeamsToMatches(result.teams, matches);
      const suggestions: Record<string, string> = {};
      teamMatches.mapped.forEach((entry) => {
        (['team1', 'team2'] as const).forEach((side) => {
          const recapTeam = entry[side];
          const scheduleTeam = entry.match[side];
          if (isBlind(recapTeam.name)) return;
          recapTeam.players.forEach((line) => {
            const player = suggestRecapPlayer(line, scheduleTeam);
            if (player?.id !== undefined && player?.id !== null) {
              suggestions[line.lineId] = String(player.id);
            }
          });
        });
      });
      setParsed(result);
      setFileName(file.name);
      setPlayerMap(suggestions);
      if (!teamMatches.mapped.length) {
        setError(
          'No teams in this recap match the selected week and league. Check the league, block and week selectors.',
        );
      } else if (teamMatches.unmatchedTeams.length) {
        setError(
          `These recap teams are not scheduled in the selected week: ${teamMatches.unmatchedTeams.join(', ')}.`,
        );
      }
    } catch (parseError) {
      setParsed(null);
      setError(
        parseError instanceof Error
          ? parseError.message
          : 'Unable to read this recap PDF.',
      );
    } finally {
      setIsReading(false);
    }
  };

  const save = async () => {
    if (!parsed || !selectedLeague || !blockId || !canSave) return;
    setIsSaving(true);
    setError('');
    let savedCount = 0;
    try {
      for (const entry of mapping.mapped) {
        const playerIdsByTeam = {
          team1: entry.team1.players.map((line) => playerMap[line.lineId]),
          team2: entry.team2.players.map((line) => playerMap[line.lineId]),
        };
        const saved = await saveImportedRecapMatch({
          entry,
          playerIdsByTeam,
          leagueId: selectedLeague,
          weekNumber,
          blockId,
          gamesPerWeek,
          playersPerGame,
          blindScore,
          pointsSource,
        });
        if (!saved) {
          throw new Error(
            `Import stopped after ${savedCount} match(es). Recheck the last match and retry.`,
          );
        }
        savedCount += 1;
        setProgress(`Saving match ${savedCount} of ${mapping.mapped.length}…`);
      }
      const refreshed = await getAllMatchesDataByWeekAndBlock(
        weekNumber,
        blockId,
        selectedLeague,
      );
      onImported(refreshed);
      setOpen(false);
      reset();
    } catch (saveError) {
      const refreshed = await getAllMatchesDataByWeekAndBlock(
        weekNumber,
        blockId,
        selectedLeague,
      ).catch(() => null);
      if (refreshed) onImported(refreshed);
      setError(
        saveError instanceof Error
          ? savedCount
            ? `Saved ${savedCount} of ${mapping.mapped.length} matches. ${saveError.message}`
            : saveError.message
          : 'Unable to save this recap.',
      );
    } finally {
      setIsSaving(false);
      setProgress('');
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
        disabled={
          disabled ||
          !selectedLeague ||
          !blockId ||
          !weekNumber ||
          isReading ||
          isSaving
        }
        onClick={() => setOpen(true)}
      >
        <FileUp className="h-4 w-4" />
        Import recap
      </Button>
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!isSaving && !isReading) {
            setOpen(nextOpen);
            if (!nextOpen) reset();
          }
        }}
      >
        <DialogContent
          className="fixed inset-x-0 top-[5vh] mx-auto flex h-[90vh] max-h-[90vh] w-[96vw] max-w-[96vw] flex-col overflow-hidden rounded-md border sm:max-w-[96vw] 2xl:max-w-[1600px]"
          onPointerDownOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => {
            if (isReading || isSaving) event.preventDefault();
          }}
        >
          <DialogHeader className="shrink-0">
            <DialogTitle>Import score recap</DialogTitle>
            <DialogDescription>
              Upload a digital recap PDF for Block {blockLabel ?? '—'}, Week{' '}
              {weekNumber}. Review team and player matches before scores are
              saved.
            </DialogDescription>
          </DialogHeader>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden pr-2">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed border-white/20 bg-white/[0.02] p-5 text-center hover:bg-white/[0.04]">
              {isReading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
              <span className="text-sm font-medium">
                {fileName || 'Choose recap PDF'}
              </span>
              <span className="text-xs text-muted-foreground">
                Digital text PDF only; scanned image PDFs are not supported yet.
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                disabled={isReading || isSaving}
                onChange={(event) => void readFile(event.target.files?.[0])}
              />
            </label>

            {parsed && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/40 px-3 py-2 text-sm">
                <span>
                  {parsed.teams.length} recap teams · {mapping.mapped.length}{' '}
                  scheduled matches matched
                </span>
                <span>
                  {parsed.date
                    ? `Recap date: ${parsed.date}`
                    : `Week ${parsed.week ?? weekNumber}`}
                </span>
              </div>
            )}

            {parsed && mapping.mapped.length > 0 && (
              <div className="space-y-3">
                <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-white/10 px-3 py-2 text-sm">
                  <legend className="px-1 text-xs text-muted-foreground">
                    Match points source
                  </legend>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="recap-points-source"
                      checked={pointsSource === 'system'}
                      onChange={() => setPointsSource('system')}
                      disabled={isSaving}
                    />
                    <span>System calculation</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="recap-points-source"
                      checked={pointsSource === 'recap'}
                      onChange={() => setPointsSource('recap')}
                      disabled={
                        isSaving ||
                        mapping.mapped.some((entry) =>
                          [entry.team1, entry.team2].some(
                            (team) =>
                              !isBlind(team.name) &&
                              team.expectedPoints === null,
                          ),
                        )
                      }
                    />
                    <span>Recap PDF totals</span>
                  </label>
                  <span className="text-xs text-muted-foreground">
                    {pointsSource === 'recap'
                      ? 'Printed team totals will be saved as the official match points.'
                      : 'Points will be calculated from the scores and League Setup.'}
                  </span>
                </fieldset>
                {mapping.mapped.map((entry: RecapMatchMapping) => (
                  <section
                    key={`${entry.match.match_id}-${entry.matchIndex}`}
                    className="rounded-lg border border-white/10 p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold">
                      <span>
                        {nameOfTeam(entry.match.team1)} vs{' '}
                        {nameOfTeam(entry.match.team2)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Lane {entry.team1.lane} / {entry.team2.lane}
                      </span>
                    </div>
                    <div className="grid gap-3 lg:grid-cols-2">
                      {(['team1', 'team2'] as const).map((side) => {
                        const recapTeam = entry[side];
                        const scheduleTeam = entry.match[side];
                        return (
                          <div key={side} className="min-w-0">
                            <p className="mb-1 text-xs font-medium text-muted-foreground">
                              {recapTeam.name}
                            </p>
                            {isBlind(recapTeam.name) ? (
                              <p className="text-xs text-muted-foreground">
                                Blind scores will use the configured score (
                                {blindScore}).
                              </p>
                            ) : recapTeam.players.length === 0 ? (
                              <p className="text-xs text-destructive">
                                No player scores found for this team.
                              </p>
                            ) : (
                              <div className="space-y-1">
                                {recapTeam.players.map((line) => {
                                  const roster = Array.isArray(
                                    scheduleTeam?.players,
                                  )
                                    ? scheduleTeam.players
                                    : [];
                                  const selectedId =
                                    playerMap[line.lineId] ?? '';
                                  const duplicateKey = `${entry.matchIndex}:${side}:${selectedId}`;
                                  const isDuplicate = Boolean(
                                    selectedId &&
                                    duplicateRosterSelections.has(duplicateKey),
                                  );
                                  const isAddingThisPlayer =
                                    newPlayerTarget?.lineId === line.lineId;
                                  return (
                                    <div
                                      key={line.lineId}
                                      className="space-y-1"
                                    >
                                      <div className="grid grid-cols-[minmax(110px,1fr)_minmax(150px,1.3fr)_auto] items-center gap-2 text-xs">
                                        <span
                                          className="truncate"
                                          title={line.name}
                                        >
                                          {line.name}
                                        </span>
                                        <select
                                          className="h-8 min-w-0 rounded-md border border-white/15 bg-background px-2 text-xs"
                                          value={
                                            isAddingThisPlayer
                                              ? ADD_PLAYER_VALUE
                                              : selectedId
                                          }
                                          disabled={isSaving || isAddingPlayer}
                                          onChange={(event) => {
                                            const value = event.target.value;
                                            if (value === ADD_PLAYER_VALUE) {
                                              setPlayerMap((current) => ({
                                                ...current,
                                                [line.lineId]: '',
                                              }));
                                              setNewPlayerTarget({
                                                lineId: line.lineId,
                                                teamId: String(scheduleTeam.id),
                                                name: line.name.toLocaleUpperCase(),
                                              });
                                              setAddPlayerError('');
                                              return;
                                            }
                                            setNewPlayerTarget(null);
                                            setPlayerMap((current) => ({
                                              ...current,
                                              [line.lineId]: value,
                                            }));
                                          }}
                                          aria-label={`Match ${line.name} to a roster player`}
                                        >
                                          <option value="">
                                            Choose roster player
                                          </option>
                                          {roster.map((player: any) => (
                                            <option
                                              key={player.id}
                                              value={String(player.id)}
                                            >
                                              {rosterName(player)}
                                            </option>
                                          ))}
                                          <option value={ADD_PLAYER_VALUE}>
                                            ＋ Add new player
                                          </option>
                                        </select>
                                        <span
                                          className={
                                            isDuplicate
                                              ? 'text-destructive'
                                              : 'whitespace-nowrap text-muted-foreground'
                                          }
                                        >
                                          HDC {line.handicap} ·{' '}
                                          {line.games.join(' / ')}
                                        </span>
                                      </div>
                                      {isAddingThisPlayer && (
                                        <div className="ml-[calc(110px+0.5rem)] flex flex-wrap items-center gap-2">
                                          <Input
                                            value={newPlayerTarget.name}
                                            onChange={(event) =>
                                              setNewPlayerTarget((current) =>
                                                current
                                                  ? {
                                                    ...current,
                                                    name: event.target.value.toLocaleUpperCase(),
                                                  }
                                                  : current,
                                              )
                                            }
                                            aria-label={`New player name for ${line.name}`}
                                            className="h-8 min-w-[160px] flex-1 text-xs"
                                            disabled={isAddingPlayer}
                                          />
                                          <Button
                                            type="button"
                                            size="sm"
                                            className="h-8"
                                            disabled={
                                              isAddingPlayer ||
                                              !newPlayerTarget.name.trim()
                                            }
                                            onClick={() =>
                                              void addImportedPlayer()
                                            }
                                          >
                                            {isAddingPlayer
                                              ? 'Adding…'
                                              : 'Add player'}
                                          </Button>
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="h-8"
                                            disabled={isAddingPlayer}
                                            onClick={() => {
                                              setNewPlayerTarget(null);
                                              setAddPlayerError('');
                                            }}
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      )}
                                      {isAddingThisPlayer && addPlayerError && (
                                        <p
                                          role="alert"
                                          className="ml-[calc(110px+0.5rem)] text-xs text-destructive"
                                        >
                                          {addPlayerError}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {(() => {
                      const preview = pointsPreview.find(
                        (item) => item.entry.matchIndex === entry.matchIndex,
                      );
                      if (!preview) return null;
                      return (
                        <div className="mt-3 grid gap-1 border-t border-white/10 pt-2 text-xs sm:grid-cols-2">
                          {(['team1', 'team2'] as const).map((side) => {
                            const expected = entry[side].expectedPoints;
                            const calculated = preview.calculated[side].total;
                            const hasAllPlayers = entry[side].players.every(
                              (line) => Boolean(playerMap[line.lineId]),
                            );
                            const matches =
                              expected !== null &&
                              Math.abs(expected - calculated) < 0.005;
                            return (
                              <p
                                key={side}
                                className={
                                  !hasAllPlayers
                                    ? 'text-muted-foreground'
                                    : matches
                                      ? 'text-emerald-400'
                                      : expected === null
                                        ? 'text-muted-foreground'
                                        : 'text-amber-400'
                                }
                              >
                                {entry[side].name}: recap{' '}
                                {expected === null ? '—' : expected.toFixed(2)}{' '}
                                · system {calculated.toFixed(2)} pts
                                {pointsSource === 'recap' && expected !== null
                                  ? ' · recap selected'
                                  : ''}
                                {!hasAllPlayers
                                  ? ' · finish player matching to compare'
                                  : ''}
                              </p>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </section>
                ))}
              </div>
            )}

            {existingMatches.length > 0 && (
              <label className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                <input
                  type="checkbox"
                  checked={overwriteExisting}
                  onChange={(event) =>
                    setOverwriteExisting(event.target.checked)
                  }
                  disabled={isSaving}
                />
                <span>
                  Replace saved scores for {existingMatches.length} matched
                  game(s).
                </span>
              </label>
            )}
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            {progress && (
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {progress}
              </p>
            )}
            {parsed && (
              <p className="text-xs text-muted-foreground">
                {pointsSource === 'recap'
                  ? 'Printed recap team points will be saved as the official match totals. Scores and player averages still come from the recap scores and are recalculated by the system.'
                  : 'The recap’s printed point totals are for checking only. Match points and player averages will be recalculated from saved scores and League Setup.'}
                {setupConfig.team_above_average === true
                  ? ' Team-above-average points use the average currently available for each player.'
                  : ''}
              </p>
            )}
            {parsed && playersWithoutAverage > 0 && (
              <p className="text-xs text-amber-400">
                {playersWithoutAverage} selected player(s) have no saved
                pre-match average. Team-above-average points may differ from the
                recap; importing these scores will update their averages for
                future weeks.
              </p>
            )}
          </div>

          <DialogFooter className="sticky bottom-0 shrink-0 border-t bg-background pt-3">
            <Button
              variant="outline"
              disabled={isSaving || isReading}
              onClick={() => {
                setOpen(false);
                reset();
              }}
            >
              Cancel
            </Button>
            <Button disabled={!canSave} onClick={() => void save()}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importing…
                </>
              ) : (
                `Save ${mapping.mapped.length} match(es)`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
