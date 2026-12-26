import { HandicapCaps } from '../type';
import {
  HandicapImportPreview,
  HandicapImportRow
} from '../interfaces';
import { detectDelimiter } from './detectDelimiter';
import { parseLine } from './parseLine';
import { isHeaderRow } from './isHeaderRow';
import { isValidNumber } from './isValidNumber';

/* Parses import text and reports row-level validation and duplicate errors. */
export const previewHandicapImport = (
  input: string,
  existingAverages: number[],
  caps?: HandicapCaps,
): HandicapImportPreview => {
  const cleanInput = input.replace(/^\uFEFF/, '');
  const sourceLines = cleanInput.split(/\r?\n/);
  const nonEmptyLines = sourceLines
    .map((line, index) => ({ line: line.trim(), rowNumber: index + 1 }))
    .filter(({ line }) => line.length > 0);

  if (nonEmptyLines.length === 0) {
    return {
      rows: [],
      dataRowCount: 0,
      validCount: 0,
      invalidCount: 0,
      errors: ['Add data or select a non-empty file.'],
    };
  }

  const firstDelimiter = detectDelimiter(nonEmptyLines[0].line);
  const firstValues = parseLine(nonEmptyLines[0].line, firstDelimiter);
  const hasHeader = isHeaderRow(firstValues);
  const dataLines = hasHeader ? nonEmptyLines.slice(1) : nonEmptyLines;
  const existing = new Set(existingAverages.map(Number));
  const seen = new Map<number, number[]>();

  const rows: HandicapImportRow[] = dataLines.map(({ line, rowNumber }) => {
    const delimiter = detectDelimiter(line);
    const values = parseLine(line, delimiter);
    const errors: string[] = [];

    if (values.length !== 3) {
      errors.push(
        "Expected exactly three columns: AVG, Men's HDC, and Women's HDC.",
      );
    }

    const [averageText = '', menHandicapText = '', womenHandicapText = ''] =
      values;

    if (values.length === 3 && values.some((value) => value === '')) {
      errors.push('All three columns are required.');
    }

    if (averageText && !isValidNumber(averageText, 2)) {
      errors.push(
        'AVG must be a non-negative number with at most 2 decimal places.',
      );
    }

    if (menHandicapText && !isValidNumber(menHandicapText, 0)) {
      errors.push("Men's HDC must be a non-negative whole number.");
    }

    if (womenHandicapText && !isValidNumber(womenHandicapText, 0)) {
      errors.push("Women's HDC must be a non-negative whole number.");
    }

    const average =
      averageText && isValidNumber(averageText, 2) ? Number(averageText) : null;

    const men_handicap =
      menHandicapText && isValidNumber(menHandicapText, 0)
        ? Number(menHandicapText)
        : null;

    const women_handicap =
      womenHandicapText && isValidNumber(womenHandicapText, 0)
        ? Number(womenHandicapText)
        : null;

    if (caps?.enabled && men_handicap !== null && men_handicap > caps.men) {
      errors.push(`Men's HDC exceeds the league maximum of ${caps.men}.`);
    }

    if (
      caps?.enabled &&
      women_handicap !== null &&
      women_handicap > caps.women
    ) {
      errors.push(`Women's HDC exceeds the league maximum of ${caps.women}.`);
    }

    if (average !== null) {
      if (existing.has(average)) {
        errors.push(`AVG ${average} already exists in this league.`);
      }

      const rowNumbers = seen.get(average) ?? [];
      rowNumbers.push(rowNumber);
      seen.set(average, rowNumbers);
    }

    return {
      rowNumber,
      averageText,
      menHandicapText,
      womenHandicapText,
      average,
      men_handicap,
      women_handicap,
      errors,
    };
  });

  // Use Map.forEach for compatibility with projects targeting older JavaScript.
  seen.forEach((rowNumbers, average) => {
    if (rowNumbers.length > 1) {
      rows.forEach((row) => {
        if (row.average === average) {
          row.errors.push(
            `AVG ${average} is duplicated within the import (rows ${rowNumbers.join(', ')}).`,
          );
        }
      });
    }
  });

  const invalidCount = rows.filter((row) => row.errors.length > 0).length;

  const topLevelErrors =
    dataLines.length === 0
      ? ['The file contains a header but no data rows.']
      : [];

  return {
    rows,
    dataRowCount: rows.length,
    validCount: rows.length - invalidCount,
    invalidCount,
    errors: topLevelErrors,
  };
};
