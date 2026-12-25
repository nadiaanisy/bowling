/* Validates that the username contains at least 3 characters. */
export const getUsernameValidationError = (username: string) =>
  username.trim().length < 3 ? 'AUTH.VALIDATION.USERNAME_MIN_LENGTH' : '';
