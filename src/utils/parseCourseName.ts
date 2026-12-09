export type ParsedCourseName = {
  // The letters, for example CSCI. Several courses in one faculty share them, so always show the number too.
  prefix: string;
  // The letters and number as people say them, for example "CSCI 1110".
  code: string;
  title: string;
  // For example "Fall 2024".
  term: string;
};

// Dal names a course "CSCI1110 - Intro to Computer Science (Sec 1 & 2) - 2024/2025 Fall". Brightspace's own "Code" field is
// only a registration number and a term code (like 10763.202510), so the code, title and term are read out of the name.
const courseNamePattern =
  /^([A-Z]{2,5})\s?(\d{3,4}[A-Z]?)\s*-\s*(.+?)(?:\s*\(Sec[^)]*\))?\s*-\s*(\d{4})\/(\d{4})\s+(Fall|Winter|Summer)\s*$/;

// Returns null when a name does not follow Dal's pattern, so the caller can show the name as it is.
// UNVERIFIED: Summer is placed in the second year of the academic year (2024/2025 Summer is summer 2025).
export function parseCourseName(name: string): ParsedCourseName | null {
  const match = courseNamePattern.exec(name.trim());
  if (!match) {
    return null;
  }
  const [, prefix, number, title, firstYear, secondYear, season] = match;
  return {
    prefix,
    code: `${prefix} ${number}`,
    title: title.trim(),
    term: `${season} ${season === "Fall" ? firstYear : secondYear}`,
  };
}
