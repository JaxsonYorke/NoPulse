# Reading Brightspace's web pages (`src/brightspaceWeb/`)

Some things the owner can see in Brightspace's web app are refused by the API for a student at Dal. The first one found: the
"did I submit?" API call answers 403, but the web app's **Submission History** page lists the submitted file and its date.
`src/brightspaceWeb/` is the small library for reading such pages. It is a second door next to `brightspaceGet`, with the
same rules, and it should be the only place that reads HTML (decision 0034).

## Rules
- Read only: GET only, through the same request queue (2 at once, 250 ms apart). Never submit a form.
- Use it **only when the API cannot give the answer**. The API is stable and structured, a page can change without warning.
- Signed out (401, or a redirect to the login page) throws `SignedOutError`. A refused page throws `HttpError`. Offline throws `OfflineError`.
- A page that loads but no longer has the expected table or column throws `FormatError`, which is reported to PostHog as an
  `api problem` with status 0 and a fixed kind (`apiCallNames` in `src/api/analyticsEvents.ts`). It is never read as
  "nothing there": the caller treats it as "unknown" and falls back to something the person controls (the Done tick).
- Never put a page's text, names, student numbers or addresses in an event, a log or a saved sample.

## Pieces
| File | Job |
| --- | --- |
| `brightspaceWebGet.ts` | Fetches one page as text, with the shared errors and the PostHog report for a refused page |
| `htmlTables.ts` | The only file that imports the HTML parser (htmlparser2). `readHtmlTables` and `findTableBySummary` |
| `pages/<name>Page.ts` | One file per page: its address, a parser that picks the table and column, and a `get…` function |
| `samples/<name>Samples.ts` | A saved page shape with invented values, used by the tests |

## Adding a page
1. Find the page in the web app and note its address. Read its shape without keeping real data (tags, table summary,
   header labels, text masked).
2. Add its kind to `apiCallNames`.
3. Add `pages/<name>Page.ts` with `parse…(html, path)` (throws `FormatError` when the shape is wrong) and `get…`.
4. Add a sample with invented values and tests, including "the table is gone" and "a cell is in a new form".
5. Add a line to the table below.

## Pages
| Page | Address | Gives | Used by |
| --- | --- | --- | --- |
| Submission history | `/d2l/lms/dropbox/user/folders_history.d2l?db={folderId}&grpid=0&isprv=0&bp=0&ou={courseId}` | Times the student submitted | `dueRepository` when the submissions API answers 403 |

The submission history table has the summary "List of file submissions for the selected assignments", the headers
Submission ID, Submission(s) and Date Submitted, and dates like `Dec 4, 2026 9:58 PM` (Dal time zone).

A submission with several files lists the extra files on their own rows with the ID and date blank (found 2026-12-14 on an assignment with 3 files); those rows are skipped.

## Testing
The parsers are plain functions, tested with the saved samples (`npm test`). Whether the live page still matches is only known
on the phone: a changed page shows up as an `api problem` with status 0 in PostHog.
