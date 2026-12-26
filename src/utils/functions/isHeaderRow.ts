/* Identifies a supported AVG / men's / women's handicap header row. */
export const isHeaderRow = (values: string[]): boolean => {
  const normalized = values.map((value) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z]/g, ''),
  );
  return (
    normalized.length >= 3 &&
    (normalized[0] === 'avg' || normalized[0] === 'average') &&
    (normalized[1].includes('men') || normalized[1] === 'mhdc') &&
    (normalized[2].includes('women') ||
      normalized[2] === 'womanshdc' ||
      normalized[2] === 'fhdc')
  );
};
