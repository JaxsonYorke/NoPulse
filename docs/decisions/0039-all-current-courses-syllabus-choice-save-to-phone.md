# 0039: All current courses, a chosen syllabus file, and saving files to the phone

Date: 2026-12-16. Status: accepted (the owner asked for each).

## Courses the app follows
Today, Inbox, Grades, the GPA screen, notifications, the calendar sync and the widget now use every course that the person
can open, that is not past and that is not hidden (`isFollowedCourse` in `src/utils/courseFilters.ts`). Before, a course also had
to be pinned. Pinning now only puts a course at the top of the Courses list. To drop a course from the app, hide it.
Cost: more courses means more requests on a refresh. They still go through the request queue and the cache, so the rate stays low.
Replaces the "pinned courses only" rule of the earlier phase decisions.

## Choosing the syllabus
"Find syllabus" (and press and hold on "Syllabus", and "Choose the syllabus file" in the course menu) opens a list of every file in the
course's Content. The choice is saved per course in the settings table as `syllabusFile-<course id>` (the file's Brightspace address;
no migration). With no choice the header still picks a file named like a syllabus. Screen: `SyllabusPickerScreen`.

## Saving a file to the phone
The PDF viewer has a download button, and press and hold on a file row (Files tab) or a file topic (Content tab) offers "Download to
the phone". The person picks a folder with Android's chooser (`Directory.pickDirectoryAsync`), so no storage permission is needed.
Code: `src/files/saveFileToPhone.ts`. The file goes only to the folder the person chose.
