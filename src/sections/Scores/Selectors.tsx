import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import { Badge } from '../../components/badge';
import { Label } from '../../components/label';
import {
  handleBlockChanged,
  handleWeekChanged
} from '../../functions/scores';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/select';

type ScoreSelectorsProps = {
  blockNumber: number | null;
  weekInScores: string;
  blocksData: any[];
  weeksAvailable: number[];
  weekStatuses: Record<number, 'complete' | 'partial' | 'needed'>;
  setBlockNumber: any;
  setWeekInScores: any;
  setScores: any;
  setActivePlayers: any;
  disabled?: boolean;
};

export default function ScoreSelectors({
  blockNumber,
  weekInScores,
  blocksData,
  weeksAvailable,
  weekStatuses,
  setBlockNumber,
  setWeekInScores,
  setScores,
  setActivePlayers,
  disabled = false,
}: ScoreSelectorsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Match</CardTitle>
        <CardDescription>
          Choose a block and week to input scores
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="block-select">Block</Label>
            <Select
              disabled={disabled}
              value={blockNumber?.toString() ?? ''}
              onValueChange={(v) =>
                handleBlockChanged(
                  Number(v),
                  setBlockNumber,
                  setWeekInScores,
                  setScores,
                  setActivePlayers,
                )
              }
            >
              <SelectTrigger id="select-block">
                <SelectValue placeholder="Select block" />
              </SelectTrigger>
              <SelectContent>
                {blocksData.map((block) => (
                  <SelectItem key={block.id} value={block.id.toString()}>
                    Block {block.number}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="week">Week</Label>
            <Select
              value={weekInScores || ''}
              onValueChange={(val) =>
                handleWeekChanged(
                  val,
                  setWeekInScores,
                  setScores,
                  setActivePlayers,
                )
              }
              disabled={disabled || !blockNumber || weeksAvailable.length === 0}
            >
              <SelectTrigger id="week">
                <SelectValue placeholder="Select week" />
              </SelectTrigger>
              <SelectContent>
                {weeksAvailable.length > 0 ? (
                  weeksAvailable.map((week) => (
                    <SelectItem key={week} value={week.toString()}>
                      <span className="flex w-full items-center justify-between gap-4">
                        <span>Week {week}</span>
                        <Badge
                          variant="outline"
                          className={
                            weekStatuses[week] === 'complete'
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : weekStatuses[week] === 'partial'
                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                                : 'border-slate-500/30 bg-slate-500/10 text-slate-300'
                          }
                        >
                          {weekStatuses[week] === 'complete'
                            ? 'Completed'
                            : weekStatuses[week] === 'partial'
                              ? 'Partially entered'
                              : 'Need scores'}
                        </Badge>
                      </span>
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem disabled value="none">
                    No weeks found
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
