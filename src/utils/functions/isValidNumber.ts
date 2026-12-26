/* Validates a non-negative numeric value with a maximum decimal precision. */
export const isValidNumber = (value: string, decimals: number): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;

  const number = Number(trimmed);
  if (!Number.isFinite(number) || number < 0) return false;

  const decimalPart = trimmed.split('.')[1];
  return !decimalPart || decimalPart.length <= decimals;
};
