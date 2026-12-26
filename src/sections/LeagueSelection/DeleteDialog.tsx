import type React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/alert-dialog';
import { Loader2 } from 'lucide-react';
import { UseHook } from '../../utils/hooks';

interface DeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  confirmMessage: React.ReactNode;
  confirmAction: () => void | Promise<void>;
  deletingLeague: boolean;
  setDeletingLeague: (value: boolean) => void;
}

export default function DeleteDialog({
  open,
  onOpenChange,
  confirmMessage,
  confirmAction,
  deletingLeague,
  setDeletingLeague,
}: DeleteDialogProps) {
  const { t } = UseHook();

  const handleDelete = async (event: React.MouseEvent) => {
    event.preventDefault();

    if (deletingLeague) return;

    setDeletingLeague(true);
    let succeeded = false;

    try {
      await confirmAction();
      succeeded = true;
    } catch (error) {
      console.error('Failed to delete league:', error);
    } finally {
      setDeletingLeague(false);

      if (succeeded) {
        onOpenChange(false);
      }
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="glass border-border/50">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('COMMON.DELETE_DIALOG.TITLE')}</AlertDialogTitle>

          <AlertDialogDescription>{confirmMessage}</AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deletingLeague}>
            {t('COMMON.CANCEL')}
          </AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            disabled={deletingLeague}
            onClick={handleDelete}
          >
            {deletingLeague ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('COMMON.DELETE_DIALOG.DELETING')}
              </>
            ) : (
              t('COMMON.DELETE_DIALOG.DELETE')
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
