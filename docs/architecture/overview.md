# Architecture overview

Data flows one way: Brightspace feeds the API client, which fills a cache. A local database holds
only the owner's own data. Screens read from both.

```mermaid
flowchart TD
  Dal[Dal Brightspace<br/>Valence REST API] --> Client[Login + API client<br/>session cookies, Zod]
  Client --> Cache[Query cache<br/>TanStack Query]
  Client --> Db[Local SQLite<br/>plain expo-sqlite, personal data]
  Cache --> Screens[Screens<br/>Today, Courses, Grades, Inbox]
  Db --> Screens
  Screens --> Calendar[Calendar sync]
  Screens --> Notifications[Notifications]
  Screens -.-> Widgets[Widgets, phase 2, Kotlin]
```

## Layers
- **Login and API client:** a WebView shows Dal's sign-in page. Once signed in, the session is reused
  for REST calls. If the session expires, the app asks the owner to sign in again.
- **Query cache:** keeps fetched data so the app opens fast and works offline.
- **Local SQLite:** stores things Brightspace does not know about (done checkmarks, pinned courses,
  notes, calendar sync records).
- **Screens:** the four main tabs plus course detail.
- **Device features:** calendar sync and notifications first, widgets later.

## Not done yet
Which exact Brightspace API versions and endpoints Dal allows for students is unconfirmed. Checking
this is the first task in the roadmap.
