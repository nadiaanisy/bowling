import type {
  Dispatch,
  FormEvent,
  MutableRefObject,
  SetStateAction,
} from 'react';
import { toast } from 'sonner';
import { errorToastStyle } from '../../constants/toast-styles';
import { getUsernameValidationError } from '../validation-errors/Username';
import { getPasswordValidationError } from '../validation-errors/Password';

/* Handles login form validation, authentication, and loading states. */
export const handleLoginSubmit = async (
  e: FormEvent,
  login: (username: string, password: string) => Promise<boolean>,
  username: string,
  password: string,
  setLoading: Dispatch<SetStateAction<boolean>>,
  setFieldErrors: Dispatch<
    SetStateAction<{ username: string; password: string }>
  >,
  isSubmittingRef: MutableRefObject<boolean>,
  t: (key: string) => string,
) => {
  e.preventDefault();
  if (isSubmittingRef.current) return;

  const usernameError = getUsernameValidationError(username);
  const passwordError = getPasswordValidationError(password);

  setFieldErrors({ username: usernameError, password: passwordError });
  if (usernameError || passwordError) {
    toast.error(t('AUTH.VALIDATION.CORRECT_FIELDS'), errorToastStyle);
    return;
  }

  isSubmittingRef.current = true;
  setLoading(true);
  try {
    const isLoggedIn = await login(username.trim(), password);
    if (!isLoggedIn) {
      toast.error(t('AUTH.VALIDATION.LOGIN_FAILED'), errorToastStyle);
    }
  } catch {
    toast.error(t('AUTH.VALIDATION.LOGIN_ERROR'), errorToastStyle);
  } finally {
    isSubmittingRef.current = false;
    setLoading(false);
  }
};
