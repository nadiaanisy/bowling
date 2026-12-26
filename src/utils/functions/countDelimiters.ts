/* Counts candidate delimiters while ignoring delimiters inside quoted values. */
export const countDelimiters = (line: string): Record<string, number> => {
  const counts: Record<string, number> = { ',': 0, '\t': 0, ';': 0 };
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && char in counts) {
      counts[char] += 1;
    }
  }

  return counts;
};
