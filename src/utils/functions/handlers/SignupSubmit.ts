import {
  Dispatch,
  FormEvent,
  MutableRefObject,
  SetStateAction
} from 'react';
import { toast } from 'sonner';
import {
  errorToastStyle,
  successToastStyle,
} from '../../constants/toast-styles';
import { addUser } from '../../api/addUser';
import { getPasswordValidationError } from '../validation-errors/Password';
import { getUsernameValidationError } from '../validation-errors/Username';
import { getSignupNameValidationError } from '../validation-errors/SignupName';
import { getConfirmPasswordValidationError } from '../validation-errors/ConfirmPassword';

/* Handles signup validation, account creation, and success feedback. */
export const handleSignupSubmit = async (
  e: FormEvent,
  name: string,
  username: string,
  password: string,
  confirmPassword: string,
  setLoading: Dispatch<SetStateAction<boolean>>,
  setFieldErrors: Dispatch<
    SetStateAction<{ username: string; password: string }>
  >,
  setSignupNameError: Dispatch<SetStateAction<string>>,
  setConfirmPasswordError: Dispatch<SetStateAction<string>>,
  onSuccess: () => void,
  isSubmittingRef: MutableRefObject<boolean>,
  t: (key: string) => string,
) => {
  e.preventDefault();
  if (isSubmittingRef.current) return;

  const nameError = getSignupNameValidationError(name);
  const usernameError = getUsernameValidationError(username);
  const passwordError = getPasswordValidationError(password);
  const confirmationError = getConfirmPasswordValidationError(
    password,
    confirmPassword,
  );

  setSignupNameError(nameError);
  setConfirmPasswordError(confirmationError);

  setFieldErrors({
    username: usernameError,
    password: passwordError || confirmationError,
  });

  if (nameError || usernameError || passwordError || confirmationError) {
    toast.error(t('AUTH.VALIDATION.CORRECT_FIELDS'), errorToastStyle);
    return;
  }

  isSubmittingRef.current = true;
  setLoading(true);
  try {
    const user = await addUser(name.trim(), username.trim(), password);
    // addUser owns failure notifications and returns null on failure.
    if (!user) return;

    toast.success(
      `${t('AUTH.VALIDATION.ACCOUNT_CREATED')} (${user.user_name})`,
      successToastStyle,
    );
    onSuccess();
  } catch {
    // Defensive fallback for unexpected failures outside addUser's handled errors.
    toast.error(t('AUTH.VALIDATION.SIGNUP_ERROR'), errorToastStyle);
  } finally {
    isSubmittingRef.current = false;
    setLoading(false);
  }
};
