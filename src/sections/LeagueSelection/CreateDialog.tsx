import {
  Loader2,
  Plus,
  Layers
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/dialog';
import { UseHook } from '../../utils/hooks';
import {
  errorToastStyle,
  successToastStyle,
} from '../../utils/constants/toast-styles';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import type { League } from '../../utils/interfaces';
import { catchError } from '../../utils/functions/toasts';
import { handleCreateLeague } from '../../utils/functions/handlers/CreateLeague';
import { updateLeagueName } from '../../utils/functions/handlers/UpdateLeagueName';

interface CreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newLeagueName: string;
  setNewLeagueName: (value: string) => void;
  creatingLeague: boolean;
  setCreatingLeague: (value: boolean) => void;
  userId?: string | number;
  setListOfLeaguesByUser: React.Dispatch<React.SetStateAction<League[]>>;
  editingLeague?: League | null;
}

export default function CreateDialog({
  open,
  onOpenChange,
  newLeagueName,
  setNewLeagueName,
  creatingLeague,
  setCreatingLeague,
  userId,
  setListOfLeaguesByUser,
  editingLeague = null,
}: CreateDialogProps) {
  const { t } = UseHook();

  const createLeague = async () => {
    if (creatingLeague) return;

    if (editingLeague) {
      if (userId === null || userId === undefined) {
        toast.error(t('COMMON.ERROR.USER_NOT_IDENTIFIED'), errorToastStyle);
        return;
      }

      setCreatingLeague(true);

      try {
        const updatedLeague = await updateLeagueName(
          editingLeague.id,
          userId,
          newLeagueName,
          t,
        );

        if (!updatedLeague) return;

        setListOfLeaguesByUser((currentLeagues) =>
          currentLeagues.map((league) =>
            league.id === updatedLeague.id ? updatedLeague : league,
          ),
        );

        setNewLeagueName(updatedLeague.name);
        onOpenChange(false);

        toast.success(t('COMMON.SUCCESS.LEAGUE_UPDATED'), successToastStyle);
      } catch (err) {
        catchError(t('COMMON.ERROR.UPDATE_LEAGUE'), err, t);
      } finally {
        setCreatingLeague(false);
      }

      return;
    }

    await handleCreateLeague(
      creatingLeague,
      setCreatingLeague,
      newLeagueName,
      userId,
      setListOfLeaguesByUser,
      setNewLeagueName,
      onOpenChange,
      t,
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="glass border-border/50 top-[30%] md:top-[30%] left-[4%] md:left-[36.6%]"
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            <span className="gradient-text">
              {editingLeague
                ? t('COMMON.LEAGUE_DIALOG.EDIT_TITLE')
                : t('COMMON.LEAGUE_DIALOG.CREATE_TITLE')}
            </span>
          </DialogTitle>

          <DialogDescription>
            {editingLeague
              ? t('COMMON.LEAGUE_DIALOG.EDIT_DESCRIPTION')
              : t('COMMON.LEAGUE_DIALOG.CREATE_DESCRIPTION')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="leagueName">
              {t('COMMON.LEAGUE_DIALOG.LEAGUE_NAME')}
            </Label>

            <Input
              id="leagueName"
              value={newLeagueName}
              onChange={(event) => setNewLeagueName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  void createLeague();
                }
              }}
              placeholder={t('COMMON.LEAGUE_DIALOG.NAME_PLACEHOLDER')}
              className="bg-input border-border/50"
              autoFocus
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              setNewLeagueName('');
            }}
            disabled={creatingLeague}
          >
            {t('COMMON.CANCEL')}
          </Button>

          <Button
            onClick={() => void createLeague()}
            disabled={creatingLeague || !newLeagueName.trim()}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 shadow-md shadow-purple-500/30"
          >
            {creatingLeague ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {editingLeague ? t('COMMON.SAVING') : t('COMMON.CREATING')}
              </>
            ) : editingLeague ? (
              <>
                <Layers className="h-4 w-4" />
                {t('COMMON.SAVE_CHANGES')}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" />
                {t('COMMON.CREATE_LEAGUE')}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
