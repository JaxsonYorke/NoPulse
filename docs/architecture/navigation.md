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
  These screens are designed in `docs/design/index.html` and not built yet.

- The web view opens pages the app does not support yet (quizzes, discussions, dropbox).
  It reuses the existing login, so the phone browser is never needed.
- `Login` exists only when no session is found. `Main` and `Course` exist only when signed in. The
  navigator switches by itself when the session check changes (decision 0010). While the check runs, or
  when Brightspace cannot be reached, `App.tsx` shows a status screen instead of the navigator.
- Built with React Navigation 7 using the static API. See `decisions/0002-react-navigation.md`.
- Deep links (for example, opening a course from a notification) come from a `linking` setup added later.
