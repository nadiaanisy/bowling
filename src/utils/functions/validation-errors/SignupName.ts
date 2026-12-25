/* Validates that the name contains at least 2 characters. */
export const getSignupNameValidationError = (name: string) =>
  name.trim().length < 2 ? 'AUTH.VALIDATION.NAME_MIN_LENGTH' : '';
