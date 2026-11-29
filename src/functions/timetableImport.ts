import type { LaneAssignmentMatch } from '../utils/type';
import type { LeagueTeam } from '../utils/interfaces';
import * as pdfjs from 'pdfjs-dist/webpack';

type PdfTextLine = {
  y: number;
  text: string;
  items: Array<{ text: string; x: number }>;
};

export type ParsedLaneAssignment = {
  sessionDate: string;
  seasonName: string | null;
  matches: Array<Omit<LaneAssignmentMatch, 'team1Id' | 'team2Id'>>;
};

const groupTextLines = (items: any[]): PdfTextLine[] => {
  const entries = items
    .filter((item) => typeof item.str === 'string' && item.str.trim())
    .map((item) => ({
      text: String(item.str).trim(),
      x: Number(item.transform?.[4] ?? 0),
      y: Number(item.transform?.[5] ?? 0),
    }))
    .sort((left, right) => right.y - left.y || left.x - right.x);
  const lines: Array<{ y: number; items: typeof entries }> = [];
  entries.forEach((entry) => {
    const line = lines.find((candidate) => Math.abs(candidate.y - entry.y) < 2);
    if (line) line.items.push(entry);
    else lines.push({ y: entry.y, items: [entry] });
  });
  return lines
    .map((line) => {
      const ordered = line.items.sort((left, right) => left.x - right.x);
      return {
        y: line.y,
        items: ordered.map(({ text, x }) => ({ text, x })),
        text: ordered.map((item) => item.text).join(' '),
      };
    })
    .sort((left, right) => right.y - left.y);
};

const toSessionDate = (
  dateText: string,
  defaultYear?: number,
  seasonYear?: number,
): string | null => {
  const match = dateText.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  let year = Number(
    match[3] ?? defaultYear ?? seasonYear ?? new Date().getFullYear(),
  );
  if (year < 100) year += 2000;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

const laneEntriesFromLine = (line: PdfTextLine) => {
  const entries: Array<{ laneNumber: number; teamName: string }> = [];
  const textualMatches = Array.from(
    line.text.matchAll(/\bLane\s*(\d+)\s+(.+?)(?=\s+Lane\s*\d+\b|$)/gi),
  );
  textualMatches.forEach((match) => {
    const teamName = match[2].replace(/[|]+/g, ' ').trim();
    if (teamName) entries.push({ laneNumber: Number(match[1]), teamName });
  });
  if (entries.length) return entries;

  const laneLabels: Array<{ laneNumber: number; x: number }> = [];
  line.items.forEach((item, index) => {
    const full = item.text.match(/^Lane\s*(\d+)$/i);
    if (full) {
      laneLabels.push({ laneNumber: Number(full[1]), x: item.x });
      return;
    }
    if (
      /^Lane$/i.test(item.text) &&
      /^\d+$/.test(line.items[index + 1]?.text ?? '')
    ) {
      laneLabels.push({
        laneNumber: Number(line.items[index + 1].text),
        x: item.x,
      });
    }
  });
  laneLabels.forEach((lane, index) => {
    const nextLane = laneLabels[index + 1];
    const teamName = line.items
      .filter(
        (item) =>
          item.x > lane.x + 70 &&
          (!nextLane || item.x < nextLane.x - 5) &&
          !/^Lane\s*\d*$/i.test(item.text),
      )
      .map((item) => item.text)
      .join(' ')
      .trim();
    if (teamName) entries.push({ laneNumber: lane.laneNumber, teamName });
  });
  return entries;
};

/** Reads a digital lane-assignment PDF with adjacent lanes forming each match. */
export const parseLaneAssignmentPdf = async (
  file: File,
  defaultYear?: number,
): Promise<ParsedLaneAssignment> => {
  if (!file.name.toLowerCase().endsWith('.pdf'))
    throw new Error('Choose a PDF lane-assignment file.');
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await (pdfjs as any).getDocument({ data }).promise;
  const allLines: PdfTextLine[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    allLines.push(...groupTextLines(content.items as any[]));
  }
  const allText = allLines.map((line) => line.text).join('\n');
  const seasonName =
    allText.match(/\b(20\d{2}\s*\/\s*20\d{2})\b/)?.[1]?.replace(/\s+/g, '') ??
    null;
  const seasonYear = seasonName ? Number(seasonName.slice(0, 4)) : undefined;
  const dateLines = allLines.filter((line) =>
    /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/.test(line.text),
  );
  const dateLine =
    dateLines.find((line) => /\b\d{1,2}:\d{2}\b/.test(line.text)) ??
    dateLines.find((line) => !/Generated on/i.test(line.text)) ??
    dateLines[0];
  const sessionDate = dateLine
    ? toSessionDate(dateLine.text, defaultYear, seasonYear)
    : null;
  if (!sessionDate)
    throw new Error(
      'Could not read a valid session date from the PDF. Enter a date in the document and try again.',
    );

  const laneAssignments = allLines.flatMap(laneEntriesFromLine);
  const duplicateLane = laneAssignments.find(
    (assignment, index) =>
      laneAssignments.findIndex(
        (candidate) => candidate.laneNumber === assignment.laneNumber,
      ) !== index,
  );
  if (duplicateLane)
    throw new Error(`Lane ${duplicateLane.laneNumber} appears more than once.`);
  laneAssignments.sort((left, right) => left.laneNumber - right.laneNumber);
  if (!laneAssignments.length || laneAssignments.length % 2 !== 0)
    throw new Error(
      'The PDF must list an even number of teams, paired across adjacent lanes.',
    );

  const matches = [];
  for (let index = 0; index < laneAssignments.length; index += 2) {
    const left = laneAssignments[index];
    const right = laneAssignments[index + 1];
    if (right.laneNumber !== left.laneNumber + 1)
      throw new Error(
        `Lane ${left.laneNumber} and Lane ${right.laneNumber} are not an adjacent pair. Check the lane assignment PDF.`,
      );
    matches.push({
      lane: `${left.laneNumber}-${right.laneNumber}`,
      team1Name: left.teamName,
      team2Name: right.teamName,
    });
  }
  return { sessionDate, seasonName, matches };
};

export const normalizeScheduleTeamName = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export const resolveScheduleTeamId = (
  teamName: string,
  teams: LeagueTeam[],
): string => {
  const normalizedName = normalizeScheduleTeamName(teamName);
  const matches = teams.filter(
    (team) => normalizeScheduleTeamName(team.name) === normalizedName,
  );
  return matches.length === 1 ? String(matches[0].id) : '';
};
