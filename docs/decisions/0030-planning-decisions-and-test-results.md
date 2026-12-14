# 0030: Decisions made while planning the whole build

Date: 2026-12-10. Status: accepted (the owner answered each in chat). The plan that uses them is `plans/master-plan.md`.

## Decisions
1. **Backup goes to OneDrive, through Android's share sheet** (the owner's school account is Microsoft). Backup and restore are a file the person
   saves with the share sheet, so it works with OneDrive, a USB cable or email, with no Microsoft sign-in to build. Automatic OneDrive sync is a
   later option and must be tested first, because Dal's admin may refuse consent to a personal app. **The Google Drive switch is removed from the design.**
2. **Some writes to Brightspace are allowed** (this changes the read-only rule in AGENTS.md, but only for these four, one at a time): mark
   discussion posts read, bookmark a topic, mark a topic complete, mark an announcement read. Each needs the owner's yes **per write call**, a
   test on one item, and a note in `guides/brightspace-api-findings.md` before it ships. Submitting work is never allowed. **Test result (2026-12-10):
   announcements have no read state in the API, so "mark announcements read" is phone-only. Completion and bookmark write calls are not found yet.**
3. **Prettier and ESLint are added** (a small shared config, single quotes, 120 wide). The owner approved the two packages.
4. **Releases are built by GitHub Actions when a tag is pushed.** The signing key is kept as a GitHub secret, so nobody who reads the repo can see
   it. Guards: only the owner can push tags (a tag rule), the workflow runs only for tags and never for pull requests from forks, the secret sits
   in a protected environment that needs the owner's approval, and the key is also backed up offline by the owner.
5. **Today opens on the list.** The timeline and calendar are one tap away.
6. **One Work tab** per course (assignments and quizzes together).
7. **Office files (Word, Excel, PowerPoint) open in another app.** PDFs, images, video and text open inside the app.
8. **The name NoPulse and the package id `com.jaxsonyorke.nopulse` are final.**
9. **Censor mode is remembered and covers everywhere a grade appears:** Grades screens, notifications, feedback rows, GPA and widgets.
10. **A course's page layout is the same for every course** (the design's per-course layout and "Use for all my courses" are dropped).

11. **Feedback always goes to GitHub Issues.** There is no email address and no "send an email" option (owner, 2026-12-10). The design's email row
    and email sheet are removed.

## What the tests on 2026-12-10 changed
See "Fourth round" in `guides/brightspace-api-findings.md`. In short: the Past tab needs a different call; past terms' grades cannot be read;
announcements have no read state; instructors have no email address; quiz attempts cannot be listed; downloads support ranges; page topics are
full web pages; Dal's policy does not mention automated access but has one clause (4.3.1.13) the keep-alive could touch.
