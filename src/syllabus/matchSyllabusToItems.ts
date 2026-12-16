import { DueItem } from '../types/dueItem';
import { halifaxParts } from '../utils/halifaxTime';
import { SyllabusDate, SyllabusEntry } from './parseSyllabusDates';

export type SyllabusMatch = {
  item: DueItem;
  entry: SyllabusEntry | null;
  // 0 to 1: the share of the item's words found in the syllabus line.
  score: number;
  // What the syllabus says, taken from the matched line.
  syllabusAssigned: SyllabusDate | null;
  syllabusDue: SyllabusDate | null;
  // Compared by month and day with Brightspace; null when the syllabus gave nothing to compare.
  dueAgrees: boolean | null;
  startAgrees: boolean | null;
};

const ignoredWords = new Set(['the', 'a', 'an', 'of', 'and', 'for', 'to', 'in', 'on', 'due', 'assignment', 'quiz']);

export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !ignoredWords.has(word));
}

// How much of the item's title the syllabus line repeats. A number in the title ("#2") must be in the line too, so "Progress
// Report #1" never matches the line for "Progress Report #2".
export function similarity(title: string, label: string): number {
  const titleWords = wordsOf(title);
  if (titleWords.length === 0) return 0;
  const labelWords = new Set(wordsOf(label));
  const titleNumbers = titleWords.filter((word) => /^\d+$/.test(word));
  if (titleNumbers.some((number) => !labelWords.has(number))) return 0;
  return titleWords.filter((word) => labelWords.has(word)).length / titleWords.length;
}

function sameDay(date: SyllabusDate, timestamp: number): boolean {
  const { month, day } = halifaxParts(timestamp);
  return date.month === month && date.day === day;
}

const minimumScore = 0.6;

// For each Brightspace item, the syllabus line that names it best, and whether that line's dates agree with Brightspace's.
export function matchSyllabusToItems(entries: SyllabusEntry[], items: DueItem[]): SyllabusMatch[] {
  return items.map((item) => {
    let best: SyllabusEntry | null = null;
    let bestScore = 0;
    for (const entry of entries) {
      const score = similarity(item.title, entry.label);
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    }
    if (!best || bestScore < minimumScore) {
      return {
        item,
        entry: null,
        score: bestScore,
        syllabusAssigned: null,
        syllabusDue: null,
        dueAgrees: null,
        startAgrees: null,
      };
    }
    // Two dates: first opens, last is due. One date: its role says which; an unlabelled one is taken as the due date.
    const dates = best.dates;
    let syllabusAssigned: SyllabusDate | null = null;
    let syllabusDue: SyllabusDate | null = null;
    if (dates.length >= 2) {
      syllabusAssigned = dates[0];
      syllabusDue = dates[dates.length - 1];
    } else if (best.role === 'assigned') {
      syllabusAssigned = dates[0];
    } else {
      syllabusDue = dates[0];
    }
    return {
      item,
      entry: best,
      score: bestScore,
      syllabusAssigned,
      syllabusDue,
      dueAgrees: syllabusDue ? sameDay(syllabusDue, item.dueAt) : null,
      startAgrees: syllabusAssigned && item.startsAt ? sameDay(syllabusAssigned, item.startsAt) : null,
    };
  });
}
