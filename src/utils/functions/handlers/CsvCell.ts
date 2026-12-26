/* Formats a value as a CSV cell. */
export const csvCell = (value: unknown): string => {
  const text =
    value == null
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value);

  return `"${text.replace(/"/g, '""')}"`;
};
