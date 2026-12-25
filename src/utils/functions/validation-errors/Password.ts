/* Validates that the password contains at least 6 characters. */
export const getPasswordValidationError = (password: string) =>
  password.length < 6 ? 'AUTH.VALIDATION.PASSWORD_MIN_LENGTH' : '';
