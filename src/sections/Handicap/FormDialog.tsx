import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import type { FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import { UseHook } from '../../utils/hooks';
import type { HandicapSetting } from '../../utils/interfaces';

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRule: HandicapSetting | null;
  average: string;
  onAverageChange: (value: string) => void;
  menHandicap: string;
  onMenHandicapChange: (value: string) => void;
  womenHandicap: string;
  onWomenHandicapChange: (value: string) => void;
  isSaving: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function FormDialog({
  open,
  onOpenChange,
  editingRule,
  average,
  onAverageChange,
  menHandicap,
  onMenHandicapChange,
  womenHandicap,
  onWomenHandicapChange,
  isSaving,
  onSubmit,
}: FormDialogProps) {
  const { t } = UseHook();

  const isFormValid =
    average.trim() !== '' &&
    menHandicap.trim() !== '' &&
    womenHandicap.trim() !== '' &&
    Number(average) >= 0 &&
    Number(menHandicap) >= 0 &&
    Number(womenHandicap) >= 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="top-[30%] md:top-[30%] left-[4.5%] md:left-[36%]"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            {editingRule
              ? t('HANDICAP.FORM.EDIT_TITLE')
              : t('HANDICAP.FORM.ADD_TITLE')}
          </DialogTitle>

          <DialogDescription>
            {t('HANDICAP.FORM.DESCRIPTION')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit}>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="handicap-average">
                {t('HANDICAP.FORM.AVERAGE')}
              </Label>

              <Input
                id="handicap-average"
                type="number"
                min="0"
                step="0.01"
                placeholder={t('HANDICAP.FORM.AVERAGE_PLACEHOLDER')}
                value={average}
                onChange={(event) => {
                  const value = event.target.value;

                  if (value !== '' && Number(value) < 0) return;

                  onAverageChange(value);
                }}
                required
                disabled={isSaving}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="men-handicap-value">
                  {t('HANDICAP.FORM.MEN_HANDICAP')}
                </Label>

                <Input
                  id="men-handicap-value"
                  type="number"
                  min="0"
                  step="1"
                  placeholder={t('HANDICAP.FORM.MEN_PLACEHOLDER')}
                  value={menHandicap}
                  onChange={(event) => {
                    const value = event.target.value;

                    if (value !== '' && Number(value) < 0) return;

                    onMenHandicapChange(value);
                  }}
                  required
                  disabled={isSaving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="women-handicap-value">
                  {t('HANDICAP.FORM.WOMEN_HANDICAP')}
                </Label>

                <Input
                  id="women-handicap-value"
                  type="number"
                  min="0"
                  step="1"
                  placeholder={t('HANDICAP.FORM.WOMEN_PLACEHOLDER')}
                  value={womenHandicap}
                  onChange={(event) => {
                    const value = event.target.value;

                    if (value !== '' && Number(value) < 0) return;

                    onWomenHandicapChange(value);
                  }}
                  required
                  disabled={isSaving}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => {
                if (!isSaving) onOpenChange(false);
              }}
            >
              {t('COMMON.CANCEL')}
            </Button>

            <Button type="submit" disabled={isSaving || !isFormValid}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('HANDICAP.FORM.SAVING')}
                </>
              ) : editingRule ? (
                t('HANDICAP.FORM.SAVE_CHANGES')
              ) : (
                t('HANDICAP.FORM.ADD_HANDICAP')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
