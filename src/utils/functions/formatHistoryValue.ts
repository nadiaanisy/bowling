/* Formats a value as a string, using an em dash for nullish values and JSON for objects. */
export const formatHistoryValue = (value: unknown): string => {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};
