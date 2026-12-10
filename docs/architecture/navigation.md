# Navigation and screens

```mermaid
flowchart LR
  Login --> Main
  subgraph Main[Main: bottom tabs]
    Today
    Courses
    Grades
    Inbox
  end
  Courses --> Course
  subgraph Course[Course detail: top tabs]
    Content
    Files
    News
    CourseGrades[Grades]
  end
  Main -.-> WebView[Web view modal]
  Course -.-> WebView
  Main -->|profile picture, top left| Profile
  Main -->|bell, top right| Notifications
```

- Every main screen has the same top bar: profile picture left, page title centred, notifications button right.
  Pushed screens (Profile, Notifications, Course) show a back arrow instead of the profile picture (decision 0011).
  These screens are designed in `docs/design/index.html`. Their layouts are built with fake data (see below).
- Routes in `src/navigation/RootStack.tsx` (all need a session): `Main` (the tabs), `Course`, and the pushed
  screens `Notifications`, `Profile`, `NotificationSettings`, `Appearance` and `About`. The pushed screens and the
  tabs draw their own top bar (`components/TopBar.tsx`), so the native header is off. `Navigation.tsx` passes the
  design's light and dark colours to the navigator.
- Screens currently show fake data from `src/utils/fakeData.ts` through one hook per screen (`useTodayData` and so
  on in `src/hooks/`). Replace the hook, then delete the matching fake function.
  Every screen that still reads fake data shows a red `FakeDataBanner` under its top bar. Remove the banner when its hook goes real.
  Courses is real since slice 1 (`useCoursesData`).

- The course pages live in a sub-folder, `src/screens/course/` (the viewer mirrors it as `screens/course/`): `CourseScreen` is the course home
  and its tabs open `CourseContentScreen`, `CourseWorkScreen`, `CourseDiscussionsScreen`, `CourseFilesScreen`, `CourseNewsScreen` and
  `CourseGradesScreen`. Detail pages in the same folder: `AssignmentDetailScreen`, `QuizDetailScreen`, `DiscussionTopicScreen`, `AnnouncementScreen`. The tabs share one header and tab strip (a component), and each tab can be moved or hidden by the owner (decision 0014). The existing
  `src/screens/CourseScreen.tsx` stub moves into that folder when the course home is built.

- The web view opens pages the app does not support yet (quizzes, discussions, dropbox).
  It reuses the existing login, so the phone browser is never needed.
- `Login` exists only when no session is found. `Main` and `Course` exist only when signed in. The
  navigator switches by itself when the session check changes (decision 0010). While the check runs, or
  when Brightspace cannot be reached, `App.tsx` shows a status screen instead of the navigator.
- Built with React Navigation 7 using the static API. See `decisions/0002-react-navigation.md`.
- Deep links (for example, opening a course from a notification) come from a `linking` setup added later.
