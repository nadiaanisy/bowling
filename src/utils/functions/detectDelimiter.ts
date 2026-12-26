import { countDelimiters } from './countDelimiters';

/* Detects the most likely delimiter for an import row. */
export const detectDelimiter = (line: string): string => {
  const counts = countDelimiters(line);
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    : ',';
};
