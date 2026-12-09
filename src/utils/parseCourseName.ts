export type ParsedCourseName = {
  // The letters, for example CSCI. Several courses in one faculty share them, so always show the number too.
  prefix: string;
  // The letters and number as people say them, for example "CSCI 1110".
  code: string;
  // The name with the code, the section and the term taken out. The whole name when nothing else is left.
  title: string;
  // For example "Fall 2024", or an empty string when the name has no term in it.
  term: string;
};

// Four letters and four digits anywhere in the name (CSCI1110, or CSCI 1110). Dal names usually start with it, but not all do.
const courseCodePattern = /\b([A-Z]{4})\s?(\d{4})\b/;
// "2024/2025 Fall" at the end of the name.
const termPattern = /\b(\d{4})\/(\d{4})\s+(Fall|Winter|Summer)\b/;
const sectionPattern = /\(Sec[^)]*\)/;

// Returns null when there is no course code in the name, so the caller can show the name as it is.
// Everything besides the code is optional: a name with only a code still gives a code, and the title is the rest of the name.
// UNVERIFIED: Summer is placed in the second year of the academic year (2024/2025 Summer is summer 2025).
export function parseCourseName(name: string): ParsedCourseName | null {
  const codeMatch = courseCodePattern.exec(name);
  if (!codeMatch) {
    return null;
  }
  const [codeText, prefix, number] = codeMatch;

  const termMatch = termPattern.exec(name);
  const term = termMatch
    ? `${termMatch[3]} ${termMatch[3] === "Fall" ? termMatch[1] : termMatch[2]}`
    : "";

  // Take the pieces out of the name, then tidy the dashes and spaces left behind.
  let title = name.replace(codeText, " ").replace(sectionPattern, " ");
  if (termMatch) {
    title = title.replace(termMatch[0], " ");
  }
  title = title
    .replace(/\s+/g, " ")
    .replace(/(^|\s)-(\s|$)/g, " ")
    .replace(/^[\s\-–:]+|[\s\-–:]+$/g, "")
    .replace(/\s+-\s+-\s+/g, " - ")
    .trim();

  return {
    prefix,
    code: `${prefix} ${number}`,
    title: title === "" ? name.trim() : title,
    term,
  };
}
