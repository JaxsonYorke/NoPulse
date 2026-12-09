# 0020: Opening files and topics inside the app

Date: 2026-12-08. Status: accepted as designs. None of this is built yet. It follows decisions 0016 (the downloads choice) and 0017.

## Decisions
- **A file viewer** (`FileViewerScreen`) opens course files in the app: PDF (pages, counter, search), slides (one at a time, thumbnails),
  documents (a simplified reading view with a text size control), spreadsheets (a read-only grid with sheet tabs), images (zoom) and video
  (player with speed and captions). It also has the states a real file needs: downloading, a big file on mobile data (asks first), offline and
  not saved, a kind it cannot show (offers another app), and could not open.
- **A topic viewer** (`TopicViewerScreen`) opens content that is not a file: a page (a reading view, with previous and next topic), a video,
  an outside link (opens the phone's browser and says which site), and **the web view fallback** for everything the app cannot do yet
  (quizzes, handing in work, discussion replies, embedded tools). The web view uses the same sign-in as the app, only goes to Dal's
  Brightspace and its sign-in pages (decision 0010), and has a session-ended state that returns to the same place.
- **Connected everywhere**: the Files tab, content topics, assignment files and announcement attachments open the file viewer. Content pages,
  videos, links and checklists open the topic viewer.
- **Rules**: sharing a file hands it to another app (so it leaves NoPulse), and opening a topic never marks it complete in Brightspace (that
  is a write). "Mark as read" only changes the phone.

## Still open
- How far to go with Word, Excel and PowerPoint: Android cannot draw them by itself, so they would be simplified (text, a grid, images) or
  always handed to another app. Choosing a route, and whether it needs a new package, comes before building (nothing is added without asking).
- File viewer variant A (bars hide when you tap) or B (always visible).
- Topic viewer variant A (pages in a reading view, much more to build) or B (pages in the web view too).

## Where to see it
`docs/design/index.html`: `screens/course/FileViewerScreen` and `TopicViewerScreen`.
