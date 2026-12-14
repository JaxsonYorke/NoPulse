import { reportApiProblem } from '../../api/analytics';
import { FormatError } from '../../api/brightspaceErrors';
import { halifaxTimestamp } from '../../utils/halifaxTime';
import { brightspaceWebGet } from '../brightspaceWebGet';
import { findTableBySummary, readHtmlTables } from '../htmlTables';

// The student's own submission history for one assignment: the page Brightspace's web app shows under "Submission History".
// The API refuses this for students at Dal (403), the page does not. Found 2026-12-14, see docs/architecture/web-pages.md.
export const submissionHistoryPath = (courseId: string, folderId: number) =>
  `/d2l/lms/dropbox/user/folders_history.d2l?db=${folderId}&grpid=0&isprv=0&bp=0&ou=${courseId}`;

const tableSummary = 'file submissions';
const dateHeader = 'Date Submitted';
const monthNumbers: Record<string, number> = {
  Jan: 1,
  Feb: 2,
  Mar: 3,
  Apr: 4,
  May: 5,
  Jun: 6,
  Jul: 7,
  Aug: 8,
  Sep: 9,
  Oct: 10,
  Nov: 11,
  Dec: 12,
};

// "Dec 4, 2026 9:58 PM", shown in the Dal time zone. Anything else is a changed page, not a missing date.
function parseSubmittedDate(text: string): number | null {
  const match = /^([A-Za-z]{3}) (\d{1,2}), (\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text);
  const month = match ? monthNumbers[match[1]] : undefined;
  if (!match || !month) {
    return null;
  }
  const hour = (Number(match[4]) % 12) + (match[6] === 'PM' ? 12 : 0);
  return halifaxTimestamp(Number(match[3]), month, Number(match[2]), hour, Number(match[5]));
}

// The times the student submitted. An empty list means the page loaded and nothing was handed in. A page that no longer has
// the table or column throws a FormatError, so a layout change is reported and never mistaken for "not submitted".
export function parseSubmissionHistory(html: string, path: string): number[] {
  const table = findTableBySummary(readHtmlTables(html), tableSummary);
  if (!table) {
    throw new FormatError(path, ['table: file submissions']);
  }
  const dateColumn = table.headers.indexOf(dateHeader);
  if (dateColumn === -1) {
    throw new FormatError(path, ['column: Date Submitted']);
  }
  // A submission with several files lists the extra files on their own rows, with the ID and date left blank. Those rows
  // belong to the submission above them, so they are skipped. A blank date on a row that has an ID is a changed page.
  const submissionRows = table.rows.filter((row) => !(row[0] === '' && row[dateColumn] === ''));
  return submissionRows.map((row) => {
    const time = parseSubmittedDate(row[dateColumn] ?? '');
    if (time === null) {
      throw new FormatError(path, ['cell: Date Submitted']);
    }
    return time;
  });
}

export async function getSubmissionTimes(courseId: string, folderId: number): Promise<number[]> {
  const path = submissionHistoryPath(courseId, folderId);
  try {
    return parseSubmissionHistory(await brightspaceWebGet(path, 'assignment submission page'), path);
  } catch (error) {
    if (error instanceof FormatError) {
      reportApiProblem('assignment submission page', 0);
    }
    throw error;
  }
}
