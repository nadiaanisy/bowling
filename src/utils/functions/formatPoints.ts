/** Formats displayed points with a fixed two-decimal precision. */
export const formatPoints = (value: number): string => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric.toFixed(2) : '0.00';
};
