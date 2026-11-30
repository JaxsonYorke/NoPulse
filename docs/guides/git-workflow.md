# Git workflow

## Branches and pull requests
- Never commit straight to `main`. Every task gets a branch and a pull request, so the owner can review.
- Branch names: `<type>/<slug>`, for example `feat/course-list` or `fix/session-expiry`.
- Create branches with `--no-track`. On the first push use `git push -u origin <name>`, and check that
  `git rev-parse --abbrev-ref @{upstream}` shows `origin/<same name>`.
- Say so before opening a pull request. One pull request per task. Before pushing more to a pull
  request's branch, check it is still open.
- Never force-push or delete remote branches without asking.

## Worktrees
- AI work happens in a git worktree under `.claude/worktrees/<slug>`. That folder is git-ignored.
- The owner works in the main checkout (or their own branches) at the same time.
- Because several people or sessions can share a checkout: run `git status --short` before switching
  branches and before committing, stage named paths only (never `git add -A`), never run
  `git checkout -- .`, and never use a bare `git stash`.

## Commits
- A short imperative subject, for example `Add course list screen`. Add a body when the why is not obvious.
- One idea per commit.
- AI-assisted commits end with the co-author line the tool provides.
- Commit identity for this repo is the GitHub noreply address, not a work email. Check with
  `git config user.email`.

## GitHub account
This repo belongs to the personal account (`JaxsonYorke`). A second, work account is signed in to `gh` on
this machine. Check `gh auth status` before any `gh` command that creates or pushes something.
