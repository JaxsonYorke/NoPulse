# Design documents

Status: DRAFT. The viewer, a design system page, two shared components and ten screens exist (see "What is designed").
The owner's tips are being folded in as they come.

## Why
The owner dislikes how Pulse looks (notifications, calendar, due dates, grades, and the UI overall) and
wants to design the screens before building them. Designs are clickable HTML, so a screen can be looked at
and tried in a browser before any React Native code exists.

## What it is
One self-contained file: `docs/design/index.html`. No other files, no install, no server, no network.
Double-click it, or open it from any preview (previews that load a single file are the reason it is one
file). It is a design viewer, not the app. A screen design is kept as reference once the real screen exists.

## What the viewer does
- **Sidebar and path** mirror `src/`: `screens/`, `components/`, `navigation/`, and one level of sub-folder (`screens/course/`,
  for the course pages). Every part of the path (`Design > screens > course > CourseScreen`) is clickable.
- **Design (all)** and each folder show every screen at once as small live phones, with no clicking
  through. Planned screens show as dashed placeholders.
- **Screen view** has the phone in the middle, notes below or beside it, and a vertical panel on the left:
  - **State** (normal, loading, empty, error, signed out, offline) and **Variant** (A, B).
  - **Data (fake)**: numbers, sliders and toggles that change the fake data, so crowded cases (hundreds of
    items, mostly one kind, very long titles) can be looked at. "Reset data" restores the defaults.
- **All states** shows every state of the screen side by side on one page, for the variant chosen in the
  panel (switch variants with the panel buttons, so only one variant is shown at a time).
- **Pretend offline** (top right) shows the root-level offline pill over every screen (decision 0021).
- **Theme** (System, Light, Dark), the state, variant and data values are kept while moving between views and
  across reloads (when the browser allows storing them). Back and forward work between views.
- Tapping inside the phone works (filters, rows, buttons). Where a button would open another screen, it
  opens that screen's design if it exists, or shows a message that it is not designed yet.
- **Components** (`components/`) get their own page too, in the same format as a screen. `MainTopBar` is the
  first: the top bar shared by the main screens.
- **Design system** (sidebar, above the folders) is one page with the icon library comparison, colors (light
  and dark, with contrast ratios), type, spacing and shape, and the shared components. Every swatch, icon,
  type sample and component can be commented on.
- **Icon library switch** (on the design system page): changes the icons in every screen of the viewer
  between Ionicons, Lucide and Material Icons, so they can be judged in context.

## Comments
Comments are written in the page, on the thing they are about.
- In a screen view, press **Add comment** (left panel), then click anything in the phone (a button, a row, a
  banner). Type the comment and Save. **Whole screen** comments on the screen as a whole. **Esc** leaves
  comment mode. It also works in the All states view, on the state you click.
- On the **design system page** the same panel comments on a swatch, an icon, a type sample, a component or a
  whole section. The comment records what it was on (for example "Icon: bell (Lucide)").
- Each comment records where it was made: screen, view, state, variant, the changed data values, and the
  element (its text and a path to it), so it can be reproduced. Comments can be marked **Done**, reopened,
  deleted, or jumped to with **Go to** (it restores the state, variant and data and outlines the element).
- The comment controls are a **bar across the top** of the page (above the phone). The screen's own comments open in a dropdown
  from that bar, so they never push the screen down.
- **Comments** in the sidebar lists all of them, with open count, and has a box of text to copy.

How Claude reads them (nothing to run or send):
1. Claude finds the open design tab and runs `Design.comments.json()` in it, or `Design.comments.markdown()`.
   This works for the in-app browser pane. It does not reach a separate browser such as the owner's Chrome.
2. A page loaded as a single-file preview keeps comments in memory only, and the preview reloads whenever the
   file is edited. So Claude reads the comments before editing the file, and writes any that must survive an
   edit into the `<script id="design-comments">` block in the file (the same JSON), with a `reply` and a
   `status` of `done` once handled. Comments embedded there show up in the viewer.
3. In a normal browser the comments are also saved in that browser (localStorage), so they survive a reload.
   Those cannot be read from outside, so use **Copy open as Markdown** on the Comments page and paste it into
   the chat.

A comment saved in a browser under a different id, but with the same screen and text as an embedded one, is treated as that
embedded comment (so old copies do not show as open again).

The embedded block is normally empty. It is a hand-off, not a record: decisions go in `decisions/`.

## Rules
- Plain HTML, CSS and vanilla JavaScript in that one file. No framework, no CDN, no external fonts or
  images, so it works offline and nothing is loaded from third parties.
- Fake data only. The repo is public, so never put real course names, grades, names, or anything copied
  from the owner's Brightspace into a design.
- Mobile first. The phone is one Android size, 412 x 915 (to confirm against the owner's Samsung). It is
  scaled down on small windows.
- Light and dark theme from the start, since a screen that only works in one is not finished.
- Design tokens (colors, type sizes, spacing, radius) are at the top of the file, so the real app's theme
  can be copied from them later. The current values are placeholders, not decisions.
- Screen names match the file names in `src/screens/` (`NotificationsScreen` is
  `src/screens/NotificationsScreen.tsx`), so a design and its code are easy to match up.

## How the file is organized
1. **Tokens**: colors, spacing, type.
2. **Viewer CSS**: page, sidebar, panels, phone frame, shared screen pieces.
3. **Engine**: routing, theme, panel, boards. Normally not edited.
4. **Shared pieces and screens**: first the icon data and `Design.ui` (the icon helper, top bar, tab bar, avatar,
   switch), then one block per component or screen, then the design system page. Add a screen by copying a
   screen block and changing its states, variants, controls, `render` function and notes.

Draw icons with `Design.ui.icon("bell")`, never with a hand-written SVG, so the icon library switch works.
The icon data (about 40 KB) is real shape data from the three libraries, trimmed to the icons the app uses. It is
generated from the npm packages `ionicons`, `lucide-static` and `@material-design-icons/svg`, which are licensed MIT,
ISC and Apache-2.0 (the license texts are in `docs/design/ICON-LICENSES.md`). The viewer is not shipped in the app.

A screen in a sub-folder adds `sub: "course"` (and is routed as `screens/course/CourseScreen`). A screen is registered with `Design.screen({ name, folder, summary, states, variants, controls, ui,
render, act, notes })`. `render(c)` returns the screen's HTML from `c.state`, `c.variant`, `c.data` (the
data panel values) and `c.ui` (taps made inside the screen). If the file becomes too long to work in
(roughly 2,000 lines), split section 4 into one file per screen under `docs/design/screens/` and add a
small build step that joins them back into this one file. Not needed yet.

## What each screen design contains
1. **Purpose**: one or two sentences.
2. **The screen**: interactive, with its states.
3. **Data**: where each piece comes from, using the calls in `guides/brightspace-api-findings.md`, and what
   is missing or must be merged (for example due dates come from calendar events, assignment folders and
   quizzes).
4. **Interactions**: what each tap, swipe or long press does.
5. **Variants**: when there is a real choice, show A and B and mark the chosen one.
6. **Data panel controls**: the numbers and toggles that matter for this screen.
7. **Open questions** and a **decision link** (a short file in `decisions/` once chosen).

## Process for each screen
1. Agree the purpose and the data first.
2. Draft the screen with all of its states and the controls that stress it.
3. Owner reviews in the browser and says what to change.
4. Repeat until accepted, then record any real decision.
5. The real screen is built from the accepted design, in its own branch and pull request.

## What is designed
All are drafts for the owner to react to.
- **Components:** `MainTopBar` (profile picture left, title centre, notifications button right; decision 0011) and
  `OfflineNotice` (three options for the "offline, showing saved data" message, shared by every screen).
- **Main screens:** `TodayScreen`, `CoursesScreen`, `GradesScreen`, `InboxScreen`.
- **Pushed screens:** `NotificationsScreen`, `ProfileScreen`, and the three pages Profile opens:
  `NotificationSettingsScreen`, `AppearanceScreen`, `AboutScreen`.
- **Course pages** (`screens/course/`): `CourseScreen`, the course home, with tabs Overview, Content, Work, Discussions, Files, News and Grades. Also
  `AssignmentDetailScreen`, `QuizDetailScreen`, `DiscussionTopicScreen` and `AnnouncementScreen` (detail pages, decision 0017). The older tab pages: `CourseContentScreen` (modules and topics),
  `CourseFilesScreen` (every file, with downloads), `CourseNewsScreen` (this course's announcements) and `CourseGradesScreen` (items, weights,
  standing and a "what do I need" target). The tabs share one course header and tab strip, and all show the course picked on `CourseScreen`.
  `CourseScreen` itself: The heading is the top of the screen, the tabs (Overview,
  Content, Files, News, Grades) can be moved or hidden, and the Overview is built from widgets the owner adds and orders
  (Rearrange mode, decision 0014).
- **Reminders and downloads:** `RemindersScreen` (opened by the clock button in the top bar) and `DownloadsScreen` (Profile, Downloads).
- **Feedback:** `FeedbackModeScreen` (the bubble: point at something, comment, send) and `FeedbackScreen` (opened from Profile and About): report a problem or an idea. It opens the project's GitHub Issues
  on a ready-made form (`.github/ISSUE_TEMPLATE/`), with the app and Android version filled in. Without a GitHub account, a row opens an email with the message already written.
- **Other:** `LoginScreen` (variant A is what is built, variant B is a proposal), and the design system page.
- **File and topic viewers** (`screens/course/`): `FileViewerScreen` opens files in the app (PDF, slides, document, spreadsheet, image, video)
  and `TopicViewerScreen` opens pages, videos, outside links and the web view fallback (decision 0020).
- **Your data** (`YourDataScreen`, from Profile): what is stored, backup to a file, restore, clean up and delete (decision 0022).
- **Refresh, instructors, optional tabs, error help** (decision 0025): every list can be pulled down to refresh (no "updated" line), the course page
  has an Instructors widget with an email link, Attendance, Progress, Bookmarks and Completion are optional course tabs (+ Tab), and
  `ErrorScreen` has Copy details.
- **Updates, search, GPA, widgets** (decision 0026): `UpdateScreen` (GitHub releases), `SearchScreen`, `GpaScreen`, and `components/HomeScreenWidgets`.
- **Notifications** (decision 0023): the design system page has a Notifications section (anatomy, the nine kinds, grouping, lock screen
  privacy, timing, rules), `components/SystemNotifications` shows them in the shade, on the lock screen and as a heads-up, and
  `NotificationSettingsScreen` has the choices.
- **Not designed yet:** home screen widgets, an app update flow,
  global search, and an overall GPA view (see `plans/brightspace-gaps.md` and the list of what is missing).

The calendar is not in `architecture/navigation.md` yet, so it needs to be placed in the screen map if it is wanted.

## Other ways to share the design (instead of Claude artifacts)
- **The file in the repo** (current): works offline, reviewed in pull requests, nothing to host.
- **GitHub Pages** from the public repo: the same file, viewable on the phone through a link. Free, but
  public, so fake data only (already a rule).
- **Figma**: better for pixel work and component libraries, but it is not HTML and the clickable parts are
  more limited. Could be added later for polish.
- **Real React Native screens with fake data**: the most accurate, but it is the app itself, so it comes
  after the HTML stage.

## Owner's tips so far
- HTML, viewable without extra steps; no Claude artifacts.
- Screens organized like the real app. Settings such as theme kept between views.
- Every screen visible together on one page, plus click-through.
- A clickable path, including the folder level.
- A vertical panel to change the data (counts, toggles) next to the app.
- Main screens have a profile picture button top left, the page title in the middle, and a notifications button
  top right. Notifications is a real screen. There is a profile page.
- Pick an icon library and make a design system, in the viewer, commentable. **Ionicons chosen** (decision 0012).
- The bell shows the number. Offline is a floating pill with Retry. The welcome screen comes first (decision 0013).
- Rows can be marked unread and given a note or a reminder. Course colours are chosen by the owner, and the course
  code always has its number. Today has list, timeline and calendar views, and its groups collapse.
- Grades: a censor mode, and weights entered by hand. Inbox: the owner can pin announcements themselves.
- An app icon, drawn as SVG, but not copied from Brightspace's (trademarks): four drafts on the design system page, all "Dal" lettering with a rising sun (the owner chose "Half sun": a half sun rising from behind the same simple open book as the fan of rays). Dal's own crest or logo needs Dal's permission first (trademark), so it is not drawn.
- Courses: cards or a compact list is a setting in a ⋯ menu, not two variants.
- Profile: settings are rows that open their own pages (not switches on the page), under the big header.
- The design system has a **List rows** section: six styles for the full-width rows, with a switch that restyles the whole viewer, and
  other designs for particular uses (decision 0019). `OnboardingScreen` is a first-time walk-through, also opened from Profile.
- Anything with more than one layout gets a **View** button so it can be switched in the app (decision 0018). Course content nests to any
  depth, and a tab (Work first) can be arranged.
- Courses are pinned or hidden by holding them (the app ignores Brightspace's pins), and hidden ones fold into a section at the bottom.
- Course content can be shown four ways, with a View button to switch. Files and Content have search. Today's timeline is vertical.
- A reminders button sits next to the bell, downloads are a choice (Profile, Downloads), and the feedback bubble starts a point-at-it flow
  (decision 0016). Appearance is a long, configurable page with a live preview: theme, colours, text size and font, density,
  dates, motion, privacy and the app icon.
- Not a black bar for offline: a shared notice with options. Loading skeletons have the same shapes as the real
  screen (done on every screen).
- Use Dal's colours a bit (gold and charcoal, from Dal's brand page), and make dark mode softer than black. Done as a
  proposal: gold is a fill, a darker gold is used for text and icons on white, and dark mode is charcoal.
- Press and hold: a row looks pressed straight away, and after half a second it lifts above a dimmed screen with a small menu
  (Today, Notifications, Inbox, Courses). Panel buttons show both looks; right-click also opens it.
- Configurability is a major idea of the app (decision 0014): the owner chooses what is shown and in what order. Pages should not
  have a plain bar with just a title when the heading itself can be the top.
- Feedback should be very easy for friends to give, so it goes to GitHub Issues from a page in the app, and a speech bubble next to
  the profile picture on every main screen opens it (decision 0015).
- Still to come: visual direction, apps whose look is liked, wireframe or near-final, density and fonts.
