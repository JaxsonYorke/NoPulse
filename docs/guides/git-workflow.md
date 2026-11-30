# Git workflow

## Branches and pull requests
- Every task gets a branch and a pull request, so the owner can review.
- Exception: for doc edits and very basic changes (constants, text, small UI fixes), the AI may commit
  straight to `main`, but only after asking the owner each time. Anything bigger goes through a pull request.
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
- Commit identity for this repo is the GitHub noreply address. Check with `git config user.email`.

## GitHub account
This repo belongs to the personal account (`JaxsonYorke`) and is public. Check that `gh auth status` shows
that account as active before any `gh` command that creates or pushes something.
