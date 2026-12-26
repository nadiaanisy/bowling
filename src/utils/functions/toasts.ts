import type {
  Dispatch,
  ReactNode,
  SetStateAction
} from 'react';
import { toast } from 'sonner';
import { errorToastStyle } from '../constants/toast-styles';

/* Displays error messages to the user using a consistent toast style. */
export const catchError = (
  customErrMessage: string,
  err: unknown,
  t?: (key: string) => string,
) => {
  const message = err instanceof Error ? err.message : String(err);

  const translatedMessage =
    t && message.startsWith('COMMON.ERROR.') ? t(message) : message;

  toast.error(customErrMessage + translatedMessage, errorToastStyle);
};

/* Opens a confirmation dialog with a message and action to execute when confirmed. */
export const askConfirm = (
  message: ReactNode,
  action: () => void | Promise<void>,
  setConfirmMessage: (message: ReactNode) => void,
  setConfirmAction: Dispatch<SetStateAction<() => void | Promise<void>>>,
  setConfirmOpen: (open: boolean) => void,
) => {
  setConfirmMessage(message);
  setConfirmAction(() => action);
  setConfirmOpen(true);
};
