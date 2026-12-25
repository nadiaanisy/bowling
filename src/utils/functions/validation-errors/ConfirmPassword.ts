/* Checks whether the password and confirmation password match. */
export const getConfirmPasswordValidationError = (
  password: string,
  confirmPassword: string,
) =>
  confirmPassword.length > 0 && password !== confirmPassword
    ? 'AUTH.VALIDATION.PASSWORD_MISMATCH'
    : '';
