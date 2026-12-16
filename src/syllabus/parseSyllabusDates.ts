// Reads dates out of a syllabus's text (the debug reader, see decision 0036 follow-up). Syllabi rarely say the year, so a date is a
// month and a day; the year comes from the Brightspace item it is matched to. Everything here is a guess to be checked by eye.
export type SyllabusDate = { month: number; day: number; year?: number };
export type DateRole = 'due' | 'assigned' | 'unknown';
export type SyllabusEntry = {
  // The line's own words with the dates taken out, or the line above when the dates stood alone (a table cell).
  label: string;
  // The whole line, for showing where it came from.
  line: string;
  dates: SyllabusDate[];
  role: DateRole;
  // True when the role was guessed from two dates in a row (first opens, last is due), not from a word like "due".
  isGuess: boolean;
};

const months: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};
const monthWord =
  '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
// "Sep 13", "September 13th, 2026", "13 Sep", "13th of September", "2026-09-13"
const monthFirst = new RegExp(`\\b${monthWord}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(\\d{4}))?`, 'gi');
const dayFirst = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${monthWord}\\b\\.?(?:,?\\s*(\\d{4}))?`, 'gi');
const isoDate = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
// Month first, as in Canada and the US; a day over 12 in the first place cannot be a month, so it is skipped.
const slashDate = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g;

const dueWords = /\b(due|deadline|submit(?:ted)?|submission|hand[- ]?in|handed in|turn in)\b/i;
const assignedWords = /\b(assigned|released?|posted|available|handed out|opens?|given out|distributed)\b/i;

function monthNumber(word: string): number {
  return months[word.slice(0, 3).toLowerCase()];
}

function isRealDate(month: number, day: number) {
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}

type Found = { date: SyllabusDate; start: number; end: number };

function findDates(line: string): Found[] {
  const found: Found[] = [];
  const add = (match: RegExpExecArray, date: SyllabusDate) => {
    if (!isRealDate(date.month, date.day)) return;
    const start = match.index;
    const end = start + match[0].length;
    // The same text can match two patterns ("Sep 13" and "13 Sep"); the first one found wins.
    if (found.some((other) => start < other.end && end > other.start)) return;
    found.push({ date, start, end });
  };
  for (const match of line.matchAll(monthFirst)) {
    add(match as RegExpExecArray, {
      month: monthNumber(match[1]),
      day: Number(match[2]),
      year: match[3] ? Number(match[3]) : undefined,
    });
  }
  for (const match of line.matchAll(dayFirst)) {
    add(match as RegExpExecArray, {
      month: monthNumber(match[2]),
      day: Number(match[1]),
      year: match[3] ? Number(match[3]) : undefined,
    });
  }
  for (const match of line.matchAll(isoDate)) {
    add(match as RegExpExecArray, { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) });
  }
  for (const match of line.matchAll(slashDate)) {
    const year = match[3] ? Number(match[3]) : undefined;
    add(match as RegExpExecArray, {
      month: Number(match[1]),
      day: Number(match[2]),
      year: year && year < 100 ? 2000 + year : year,
    });
  }
  return found.sort((a, b) => a.start - b.start);
}

function cleanLabel(text: string): string {
  return text
    .replace(/\b(due|deadline|assigned|released?|posted|available|opens?|by|on|from|until|to|through)\b\s*:?/gi, ' ')
    .replace(/[|•·–—-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// One entry per line that holds a date. A line with only a date (a table cell, a date on its own row) takes the nearest line above
// that has words as its label.
export function parseSyllabusDates(lines: string[]): SyllabusEntry[] {
  const entries: SyllabusEntry[] = [];
  let lastWords = '';
  for (const line of lines) {
    const found = findDates(line);
    let rest = line;
    for (const { start, end } of [...found].reverse()) rest = `${rest.slice(0, start)} ${rest.slice(end)}`;
    const label = cleanLabel(rest);
    if (found.length === 0) {
      if (label.length > 2) lastWords = line.trim();
      continue;
    }
    const dates = found.map((item) => item.date);
    let role: DateRole = 'unknown';
    let isGuess = false;
    if (dueWords.test(line) && !assignedWords.test(line)) role = 'due';
    else if (assignedWords.test(line) && !dueWords.test(line)) role = 'assigned';
    else if (dates.length >= 2) {
      role = 'assigned';
      isGuess = true;
    }
    entries.push({ label: label.length > 2 ? label : cleanLabel(lastWords), line: line.trim(), dates, role, isGuess });
  }
  return entries;
}
