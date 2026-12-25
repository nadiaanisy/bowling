export const getPasswordStrength = (password: string) => {
  if (password.length < 6) {
    return 'AUTH.VALIDATION.STRENGTH.WEAK';
  }

  if (password.length >= 10 && /[A-Z]/.test(password) && /\d/.test(password)) {
    return 'AUTH.VALIDATION.STRENGTH.STRONG';
  }

  return 'AUTH.VALIDATION.STRENGTH.GOOD';
};
