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
import { Button } from '../../components/button';
import type { HandicapSetting } from '../../utils/interfaces';
import { formatAverage } from '../../utils/functions/formatAverage';

interface DeleteDialogProps {
  singleOpen: boolean;
  onSingleOpenChange: (open: boolean) => void;
  bulkOpen: boolean;
  onBulkOpenChange: (open: boolean) => void;
  ruleToDelete: HandicapSetting | null;
  selectedCount: number;
  isSaving: boolean;
  onConfirmSingle: () => void;
  onConfirmBulk: () => void;
}

export function DeleteDialog({
  singleOpen,
  onSingleOpenChange,
  bulkOpen,
  onBulkOpenChange,
  ruleToDelete,
  selectedCount,
  isSaving,
  onConfirmSingle,
  onConfirmBulk,
}: DeleteDialogProps) {
  const { t } = UseHook();

  return (
    <>
      {/* Bulk delete dialog */}
      <Dialog open={bulkOpen} onOpenChange={onBulkOpenChange}>
        <DialogContent
          className="top-[36%] md:top-[40%] left-[4.5%] md:left-[36%]"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{t('HANDICAP.DELETE.BULK_TITLE')}</DialogTitle>

            <DialogDescription>
              {t('HANDICAP.DELETE.BULK_DESCRIPTION')
                .replace('{{count}}', String(selectedCount))
                .replace(
                  '{{plural}}',
                  selectedCount === 1 ? '' : t('HANDICAP.DELETE.PLURAL_SUFFIX'),
                )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onBulkOpenChange(false)}
            >
              {t('COMMON.CANCEL')}
            </Button>

            <Button type="button" disabled={isSaving} onClick={onConfirmBulk}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('HANDICAP.DELETE.DELETING')}
                </>
              ) : (
                t('HANDICAP.DELETE.DELETE_ALL')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single delete dialog */}
      <Dialog open={singleOpen} onOpenChange={onSingleOpenChange}>
        <DialogContent
          className="top-[36%] md:top-[40%] left-[4.5%] md:left-[36%]"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>{t('HANDICAP.DELETE.SINGLE_TITLE')}</DialogTitle>

            <DialogDescription>
              {t('HANDICAP.DELETE.SINGLE_DESCRIPTION').replace(
                '{{average}}',
                formatAverage(ruleToDelete?.average),
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onSingleOpenChange(false)}
            >
              {t('COMMON.CANCEL')}
            </Button>

            <Button type="button" disabled={isSaving} onClick={onConfirmSingle}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('HANDICAP.DELETE.DELETING')}
                </>
              ) : (
                t('HANDICAP.DELETE.DELETE')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
