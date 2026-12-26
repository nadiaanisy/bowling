import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import { Loader2 } from 'lucide-react';
import { UseHook } from '../../utils/hooks';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import type { HandicapSetting } from '../../utils/interfaces';
import { formatAverage } from '../../utils/functions/formatAverage';

interface BulkEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rules: HandicapSetting[];
  menValue: string;
  onMenValueChange: (value: string) => void;
  womenValue: string;
  onWomenValueChange: (value: string) => void;
  error: string;
  onErrorChange: (value: string) => void;
  isSaving: boolean;
  onConfirm: () => void;
}

/** Previews one field-level change across selected rules before applying it. */
export function BulkEditDialog({
  open,
  onOpenChange,
  rules,
  menValue,
  onMenValueChange,
  womenValue,
  onWomenValueChange,
  error,
  onErrorChange,
  isSaving,
  onConfirm,
}: BulkEditDialogProps) {
  const { t } = UseHook();

  const hasMenValue = menValue.trim() !== '';
  const hasWomenValue = womenValue.trim() !== '';
  const validMenValue = !hasMenValue || /^\d+$/.test(menValue.trim());
  const validWomenValue = !hasWomenValue || /^\d+$/.test(womenValue.trim());

  const validValue =
    (hasMenValue || hasWomenValue) && validMenValue && validWomenValue;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[65vh] overflow-x-hidden overflow-y-auto rounded-md border sm:max-w-5xl top-[6.5%] md:top-[20%] left-[4.5%] md:left-[22%]"
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t('HANDICAP.BULK_EDIT.TITLE')}</DialogTitle>

          <DialogDescription>
            {t('HANDICAP.BULK_EDIT.DESCRIPTION')
              .replace('{{count}}', String(rules.length))
              .replace(
                '{{plural}}',
                rules.length === 1 ? '' : t('HANDICAP.BULK_EDIT.PLURAL_SUFFIX'),
              )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="bulk-edit-men-value">
                {t('HANDICAP.BULK_EDIT.MEN_HANDICAP')}
              </Label>

              <Input
                id="bulk-edit-men-value"
                type="number"
                min="0"
                step="1"
                value={menValue}
                onChange={(event) => {
                  onMenValueChange(event.target.value);
                  onErrorChange('');
                }}
                disabled={isSaving}
                placeholder={t('HANDICAP.BULK_EDIT.KEEP_UNCHANGED')}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bulk-edit-women-value">
                {t('HANDICAP.BULK_EDIT.WOMEN_HANDICAP')}
              </Label>

              <Input
                id="bulk-edit-women-value"
                type="number"
                min="0"
                step="1"
                value={womenValue}
                onChange={(event) => {
                  onWomenValueChange(event.target.value);
                  onErrorChange('');
                }}
                disabled={isSaving}
                placeholder={t('HANDICAP.BULK_EDIT.KEEP_UNCHANGED')}
              />
            </div>
          </div>

          <p className="text-sm text-muted-foreground">
            {t('HANDICAP.BULK_EDIT.INPUT_HINT')}
          </p>

          <div className="overflow-x-auto rounded-md border">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="sticky top-0 bg-muted">
                <tr>
                  <th className="px-3 py-2">
                    {t('HANDICAP.BULK_EDIT.COLUMNS.AVERAGE')}
                  </th>
                  <th className="px-3 py-2">
                    {t('HANDICAP.BULK_EDIT.COLUMNS.FIELD')}
                  </th>
                  <th className="px-3 py-2">
                    {t('HANDICAP.BULK_EDIT.COLUMNS.CURRENT_VALUE')}
                  </th>
                  <th className="px-3 py-2">
                    {t('HANDICAP.BULK_EDIT.COLUMNS.PROPOSED_VALUE')}
                  </th>
                </tr>
              </thead>

              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id} className="border-t">
                    <td className="px-3 py-2">{formatAverage(rule.average)}</td>

                    <td className="px-3 py-2">
                      {t('HANDICAP.BULK_EDIT.BOTH_FIELDS')}
                    </td>

                    <td className="px-3 py-2">
                      {rule.men_handicap ?? '—'} / {rule.women_handicap ?? '—'}
                    </td>

                    <td className="px-3 py-2 font-medium">
                      {validValue
                        ? `${hasMenValue ? Number(menValue) : (rule.men_handicap ?? '—')} / ${hasWomenValue ? Number(womenValue) : (rule.women_handicap ?? '—')}`
                        : t('HANDICAP.BULK_EDIT.INVALID_VALUE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => onOpenChange(false)}
          >
            {t('COMMON.CANCEL')}
          </Button>

          <Button
            type="button"
            disabled={isSaving || rules.length === 0 || !validValue}
            onClick={onConfirm}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('HANDICAP.BULK_EDIT.APPLYING')}
              </>
            ) : (
              t('HANDICAP.BULK_EDIT.APPLY_CHANGES').replace(
                '{{count}}',
                String(rules.length),
              )
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
