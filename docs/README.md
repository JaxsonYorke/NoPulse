# Documentation index

Docs are organized by topic. Each folder answers one kind of question.

| Folder | Answers | Example |
|---|---|---|
| `architecture/` | How is the app built? | layers, data flow, screen map |
| `decisions/` | Why did we choose this? | one short file per decision |
| `guides/` | How do I do or follow X? | conventions, environment setup |
| `plans/` | What are we building next? | roadmap, open questions |

## Rules for these docs
- One topic per file, with a plain-language title.
- Decision files are numbered (`0001-...`) and never rewritten. If a decision changes, add a new file
  that says it replaces the old one.
- Plans may change freely. Decisions and architecture should always match the real code.

## Current contents
- architecture: [overview](architecture/overview.md), [navigation](architecture/navigation.md), [data layer](architecture/data-layer.md), [database](architecture/database.md)
- decisions: see the `decisions/` folder (0001 to 0038)
- guides: [code conventions](guides/code-conventions.md), [environment setup](guides/environment-setup.md),
  [git workflow](guides/git-workflow.md), [releasing](guides/releasing.md), [Brightspace API findings](guides/brightspace-api-findings.md),
  [testing the login on a device](guides/login-device-test.md), [testing slice 1 on the phone](guides/slice-1-device-test.md)
- plans: **[master plan](plans/master-plan.md) (start here)**, [roadmap](plans/roadmap.md), [build order](plans/build-order.md), [open questions](plans/open-questions.md), [gaps between Brightspace and the app](plans/brightspace-gaps.md)
- screens with fake data: see `architecture/navigation.md` (UI only, no Brightspace requests yet)
- design: [design documents guide](guides/design-documents.md) and the clickable viewer, `design/index.html`
