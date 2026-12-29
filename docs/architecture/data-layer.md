# Data layer

How data gets from Dal's Brightspace to a screen, and what the app does when that goes wrong. Facts about the API are in
`guides/brightspace-api-findings.md`. The decision is `decisions/0027-data-layer-and-local-database.md`.

```
Screen --> hook (useCourses, useDueItems ...) --> TanStack Query (memory)
                                                    |  saved to / restored from
                                                    v
                                            api_cache table (SQLite)
                                                    ^
                          request queue --> brightspaceGet() --> Dal Brightspace (read only)
```

## 1. One door to Brightspace: `brightspaceGet`
Every call goes through one function in `src/api/`, and screens reach it through a repository (`src/repository/`). Nothing else uses `fetch` for Brightspace.
- **Read only.** It only does `GET`. A write needs the owner's explicit approval for that specific write (AGENTS.md).
- It adds the base address and the API version (`lp` 1.64, `le` 1.100), sends the session cookies, and asks for JSON.
- It returns data or throws **one of four typed errors**, so every screen handles them the same way:

| Error | When | What the app does |
|---|---|---|
| `OfflineError` | `fetch` fails with no response | Show saved data with the offline pill. Retry when the connection returns. |
| `SignedOutError` | 401, or HTML where JSON was expected (as `getWhoAmI` already does), or a 403 after which "who am I" also says signed out (Brightspace answers 403 for things a student may not read, so a bare 403 is an `HttpError`) | Stop the queue, set the session to signed out, show the sign-in banner, send the one "sign in needed" notification. |
| `HttpError` | any other non-OK status (404, 429, 5xx) | The screen's error state for that part, with "What happened?". 429 and 5xx back off (see 3). |
| `FormatError` | Zod rejects the shape | Same as HttpError, and the details say which call and field. Other parts of the screen still show. |

- Each response is validated with **Zod**, keeping only the fields the app uses. A response that fails is **not** saved to the cache.
- A small `getJson(path, schema)` helper does fetch, parse and validate, so each endpoint file is a few lines (like `getWhoAmI.ts`).

## 2. The cache: `api_cache`
Each successful response is saved as `key` (the path and query), `body` (JSON text), `fetched_at`.
- TanStack Query's **persister** reads and writes this table. Query keys are the same as the cache key.
- **Freshness (how long before a screen asks again):**

| Resource | Fresh for | Why |
|---|---|---|
| `whoami` | 5 min | the sign-in check |
| `myenrollments` (courses) | 1 hour | rarely changes |
| due sources: dropbox folders, quizzes, calendar events | 15 min | feeds Today and due alerts |
| grade values, news | 15 min | feeds new-grade and announcement alerts |
| content `toc`, file lists | 1 hour | only fetched when a course is opened |
| grade items and weights | 1 day | change rarely |

- **Offline:** a screen shows the cached data whatever its age and the offline pill says how old it is. Nothing empties itself.
- **Pull to refresh** ignores freshness for that screen's data. **Opening the app** refreshes what is stale.
- **Sign out** deletes the whole table. A different person signing in finds nothing of the last person's.
- **Size:** keep the table under about 5 MB by not caching file contents (files are saved separately, see `DownloadsScreen`) and by dropping
  entries for courses that are no longer active after 30 days.

## 3. Being gentle: the request queue
Dal is a school system and the owner's own account is the one at risk (AGENTS.md: low request rates, cache results).
- **One queue** for the whole app. At most **2 requests at once**, and at least **250 ms** between starts.
- In debug mode, About can tune this conservatively: 1 or 2 requests at once, with a start gap of 250, 500, 1000 or
  2000 ms. Changes apply immediately and are saved on the phone; nothing can exceed the normal 2-at-once / 250-ms limit.
- Debug mode writes each direct fetch to the local `request_log` table, visible from About. Entries contain a fixed endpoint
  label, method, status, duration and an error type when there is no response; no URLs, course or item IDs, headers, request or
  response bodies, cookies or tokens are stored. Entries are not sent to analytics, and the newest 500 are retained.
- The request screen accepts a custom minimum gap from 250 to 60000 ms and a maximum concurrency from 1 to 2. The current
  defaults remain 250 ms and 2; applying a change updates the live queue immediately and saves it on the phone.
- **Identical requests in flight are shared**, so two screens asking for the same thing cause one call.
- **429 or 5xx:** wait (1 s, then 4 s, then 16 s), then stop and show the error. Never loop.
- **A full check costs about 5 requests per active course plus 2:** for 11 courses roughly 55 requests and 15 to 20 seconds. So the
  background check only asks for what is **stale** (see the table), and course pages fetch their own detail only when opened.
- Opening a course is cheap (its parts load one by one, with skeletons). Opening the app is never "refresh everything".

## 4. Refresh triggers
1. **App opens:** refresh what is stale, starting with the screen that opened.
2. **Pull down** on a list: refresh that screen's data now (no more than once every few seconds).
3. **Background check** at the rate in Notification settings (15 min, 30 min default, hour, or only when opened). Android decides the
   exact time. Skipped when offline, signed out, or "Wi-Fi only" is on and the phone is on mobile data.
4. **Reconnecting:** when the connection returns, retry what failed.
5. **Keep-alive ping** (decision 0024): one tiny request about every 15 minutes, separate from the above. The plan to test it is in 0024.

## 5. Turning raw calls into what the screens show (`src/api/` and `src/hooks/`)
- **Courses:** `myenrollments`, filtered to `Course Offering` that is active and accessible (findings). Names and codes are worked out
  as in the design (`SMPL 3101`).
- **Today (everything due):** merge dropbox folders, quizzes and calendar events per course into one list. **Remove duplicates** by course
  plus normalised title plus due time (within a minute). Times are UTC from Brightspace, shown in the phone's time zone (Dal and the phone
  are normally the same; this is the one place to check). A "Submitted" mark needs the dropbox submissions call (untested, see below).
- **Grades:** `myGradeValues` joined to the grade items and weights. Standing and the "what do I need" number are computed in the app.
- **GPA:** current standings plus past terms' final grades. The credit hours are the owner's (`course_prefs`). Brightspace may not show
  old terms (untested), so the screen must cope with a term having no data.
- **Instructors:** the class list would be needed and returns other people's data, so it was **not read**. Until the owner approves a test
  (and only instructor and teaching assistant entries are kept), the Instructors widget is a **manual list the owner types** or hides.
- **Search:** done in memory over the cached lists (about eleven courses). "Search inside course content" fetches each course's `toc` once.
- **Widgets:** the app writes a small JSON **snapshot** (the next few due items, counts) to a place the widget can read after every
  successful check. The widget never calls Brightspace.

## 6. Noticing what is new (notifications)
The app has no server, so it works out "new" itself by comparing a fresh response with what it already told the owner about.
- A **`seen_items`** table holds one row per thing: a key and a *fingerprint*: grade = `LastModified`; announcement = its id; content
  topic = `Unread`; due item = its due time. See `architecture/database.md`.
- After each successful check: anything **not in `seen_items`, or with a changed fingerprint,** is new. It becomes an inbox entry and, if
  the kind is on and the course is not muted, a local notification (quiet hours and grouping applied).
- **The very first check only records a baseline.** Nothing is announced for things that already existed.
- **Grades and feedback never show the score or the comment** in a notification, only that there is a new one (decision 0023).
- **Due-soon alerts and reminders are scheduled on the phone** (not sent): after each check or edit the app recomputes the next alerts
  and replaces the scheduled ones. Android allows a few hundred, so only the next 14 days are scheduled. These work offline and on time.
- **Late is normal** for grades, feedback and announcements (they depend on the background check running). The settings page says so.

## 7. Session
- `useSession` already checks `whoami` on open. Add: any `SignedOutError` anywhere sets the session to signed out at once.
- While signed out the queue is stopped, saved data stays readable, and the sign-in banner is on every main screen.
- Signing in again resumes the queue and refreshes what is stale. If the signed-in person's `Identifier` differs from the stored one, ask
  before keeping the old person's own data (default: keep nothing of theirs).
- The session-lifetime tests and the keep-alive are in `decisions/0024-keeping-the-session-alive.md`.

## Built so far (slice 1)
- **Edit details (decision 0029):** `db/coursePrefs.ts` reads and writes the `course_prefs` table. `courseRepository` has `getCoursePrefs`, `saveCoursePrefs` and
  `applyCoursePrefs`, which lays the owner's wording over the parsed course. `useCoursesData` merges them, and saving only re-reads the prefs (no Brightspace call).
  `components/overlays/CourseDetailsSheet.tsx` is the sheet, opened from the course hold menu on Courses. Not built yet: Pin, Hide, and the Course page entry.
`src/api/`: `brightspaceGet`, `brightspaceErrors`, `requestQueue`, `cachedGet`, `queryClient`, `whoAmIRequest`. `src/repository/`:
`courseRepository`, `userRepository`. `src/db/`: `database`, `migrations/` (the first creates `api_cache` and `meta`), `apiCache`. `courseRepository` returns the screen's own `Course` shape, and `src/hooks/useCoursesData.ts` says `offline` when the data came from the saved copy, which shows the existing `OfflineNotice` pill on the Courses screen.
Differences from the plan above:
- **No root-wide offline pill yet** (decision 0021): only the screens that read real data show the offline notice. The root pill comes
  when a second screen goes real.
- **No TanStack persister package.** `cachedGet` writes each response to `api_cache` itself and reads it back when offline. Same result with
  no new dependency. Query data is not restored into memory on start, so the first screen waits for one call or the saved copy.
- **No connectivity package.** Offline is detected from a failed `fetch`, which is the truth that matters. A package such as
  `expo-network` is only needed for "Wi-Fi only" and for retrying the moment the connection returns, so it waits for slice 4.
- **The session check works offline:** `userRepository.getWhoAmI` returns the last signed-in person when the network is down.

## Still untested (check before building the part that needs it)
- Dropbox submissions (`Submitted` marks and dates), quiz attempts, `discussions` unread counts, bookmarks, class progress, attendance.
- Whether past enrolments still return final grades.
- Whether React Native `fetch` and the WebView keep sharing cookies after the app is closed for a day (login device test).
- Whether Android runs background checks on time on the owner's Samsung (battery optimisation).
