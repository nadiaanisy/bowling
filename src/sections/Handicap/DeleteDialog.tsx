import { HandicapSetting } from '../../utils/interfaces';
import { Button } from '../../components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import { formatAverage } from '../../functions/formatAverage';
import { Loader2 } from 'lucide-react';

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
  return (
    <>
      <Dialog open={bulkOpen} onOpenChange={onBulkOpenChange}>
        <DialogContent
          className="top-[36%] md:top-[40%] left-[4.5%] md:left-[36%]"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Delete Handicap Rules</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedCount} selected handicap
              rule
              {selectedCount === 1 ? '' : 's'}? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onBulkOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={isSaving} onClick={onConfirmBulk}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete All'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={singleOpen} onOpenChange={onSingleOpenChange}>
        <DialogContent
          className="top-[36%] md:top-[40%] left-[4.5%] md:left-[36%]"
          onPointerDownOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Delete Handicap</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the handicap rule for average{' '}
              <strong>{formatAverage(ruleToDelete?.average)}</strong>? This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onSingleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={isSaving} onClick={onConfirmSingle}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
