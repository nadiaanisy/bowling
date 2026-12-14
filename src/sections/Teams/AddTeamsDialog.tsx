import type React from 'react';
import { countNewTeamNames } from '../../functions/teams';
import { Button } from '../../components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import { Textarea } from '../../components/textarea';
import {
  Loader2,
  Users
} from 'lucide-react';

interface AddTeamsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamNames: string;
  setTeamNames: (value: string) => void;
  creatingTeams: boolean;
  existingTeams: Array<{ name: string }>;
  registeredTeamsCount: number;
  maxTeams: number | null;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function AddTeamsDialog({
  open,
  onOpenChange,
  teamNames,
  setTeamNames,
  creatingTeams,
  existingTeams,
  registeredTeamsCount,
  maxTeams,
  onSubmit,
}: AddTeamsDialogProps) {
  const inputNames = teamNames
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean);

  const parsedNames = Array.from(new Set(inputNames));

  const inputNameCounts = inputNames.reduce<Map<string, number>>(
    (counts, name) => {
      const normalizedName = name.toLowerCase();
      counts.set(normalizedName, (counts.get(normalizedName) ?? 0) + 1);
      return counts;
    },
    new Map(),
  );

  const duplicateInputNames = Array.from(
    new Set(
      inputNames.filter(
        (name) => (inputNameCounts.get(name.toLowerCase()) ?? 0) > 1,
      ),
    ),
  );

  const existingNames = new Set(
    existingTeams.map((team) => team.name.trim().toLowerCase()),
  );

  const duplicateExistingNames = parsedNames.filter((name) =>
    existingNames.has(name.toLowerCase()),
  );

  const newTeamCount = countNewTeamNames(teamNames, existingTeams);
  const remainingTeamSlots =
    maxTeams === null
      ? Number.POSITIVE_INFINITY
      : Math.max(0, maxTeams - registeredTeamsCount);
  const exceedsTeamLimit = newTeamCount > remainingTeamSlots;

  const canSubmit =
    parsedNames.length > 0 &&
    duplicateInputNames.length === 0 &&
    duplicateExistingNames.length === 0 &&
    !exceedsTeamLimit &&
    !creatingTeams;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (creatingTeams) return;

        onOpenChange(nextOpen);

        if (!nextOpen) {
          setTeamNames('');
        }
      }}
    >
      <DialogContent
        className="max-h-auto overflow-x-hidden overflow-y-auto rounded-md border sm:max-w-5xl top-[25%] md:top-[12%] left-[4.5%] md:left-[22%]"
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Add Teams
          </DialogTitle>

          <DialogDescription>
            Enter one team name per line. Blank lines will be ignored. Team
            names must be unique and cannot match teams that already exist.
            {maxTeams !== null && ` ${remainingTeamSlots} team slot(s) remain.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-col gap-4">
          <Textarea
            value={teamNames}
            onChange={(event) =>
              setTeamNames(event.target.value.toLocaleUpperCase())
            }
            placeholder={`Team A
              Team B
              Team C
              Team D`}
            rows={8}
            className="min-h-[180px] max-h-[45vh] resize-y overflow-y-auto"
            disabled={creatingTeams}
            autoFocus
          />

          <div className="max-h-[18vh] shrink-0 space-y-2 overflow-y-auto text-sm">
            <p className="text-muted-foreground">
              {parsedNames.length} {parsedNames.length === 1 ? 'team' : 'teams'}{' '}
              ready to add.
            </p>

            {duplicateInputNames.length > 0 && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <p className="font-medium">Duplicate names in this list:</p>
                <p className="mt-1">{duplicateInputNames.join(', ')}</p>
              </div>
            )}

            {duplicateExistingNames.length > 0 && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <p className="font-medium">These teams already exist:</p>
                <p className="mt-1">{duplicateExistingNames.join(', ')}</p>
              </div>
            )}

            {exceedsTeamLimit && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                You entered {newTeamCount} new teams, but only{' '}
                {remainingTeamSlots} team slot(s) remain. Remove{' '}
                {newTeamCount - remainingTeamSlots} name(s) to continue.
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={creatingTeams}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={!canSubmit} className="gap-2">
              {creatingTeams ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Adding Teams...
                </>
              ) : (
                `Add ${parsedNames.length || ''} ${
                  parsedNames.length === 1 ? 'Team' : 'Teams'
                }`
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
