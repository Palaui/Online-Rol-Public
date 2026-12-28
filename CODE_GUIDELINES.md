# Code Guidelines

Project rules for branches, commits, PRs and code. They apply equally to people and to Claude.

## Core rule: one PR, one thing

Each PR does **exactly one thing**. If you find something else to fix while working, it goes in a separate PR.

- ✅ `Added - Player jump` (just the jump)
- ❌ `Added - Player jump and fixed menu and bumped Vite`

Small PRs are easier to review, easier to revert and easier to find later.

## Language

Everything in the project is in **English**: code, commits, PRs and documentation. The only exception is the game's own text, which players read in **Catalan** (see [Screens 1.1](design/GDD/GDD_Screens_General.md#11-language)).

## Change types

Every change has exactly one type. The same six types are used for **branches, commits and PR titles**:

| Type | Branch prefix | When to use it | Changes behavior? |
|---|---|---|---|
| `Added` | `added/` | Something that didn't exist: feature, scene, asset, file, document | Yes (new) |
| `Changed` | `changed/` | Something existing now works, looks or reads differently, on purpose | Yes |
| `Fixed` | `fixed/` | Something existing didn't work as intended and now does | Yes (bug) |
| `Removed` | `removed/` | Code, assets, files or features deleted | Yes (gone) |
| `Refactored` | `refactored/` | Code restructured, renamed or cleaned up with **no** change in behavior | No |
| `Bumped` | `bumped/` | Version change of a dependency or tool (`package.json`, Node, etc.) | Only as a side effect |

How to pick when in doubt:
- Was it broken? → `Fixed`. Was it working and you want it different? → `Changed`.
- Would a player notice? If not, and it's not a version bump → `Refactored`.
- Docs follow the same rules: a new document is `Added`, editing one is `Changed`.

## Branches

| Branch | Purpose | Who writes to it |
|---|---|---|
| `dev` | **Main development branch.** Default branch on GitHub; always builds and runs | Only through PRs |
| `main` | **Release branch.** Each commit on `main` is a released version | Only through release PRs from `dev` |
| `release/<version>` | Optional, in the future: stabilizing or maintaining a specific release | Only through PRs |
| `<type>/<short-description>` | Work branch: one per PR | Its author |

### Work branches

Every change starts from `dev` in its own branch and goes back to `dev` through a PR:

```
<type>/<short-description>
```

`<type>` is the [change type](#change-types) in lowercase and the description is in `kebab-case`. Examples:

```
added/player-jump
changed/menu-layout
fixed/double-jump
removed/debug-text
refactored/input-handling
bumped/vite-8.4
```

### Stacked PRs

When a change depends on another PR that isn't merged yet, branch from that PR's branch and open the PR **against it** instead of `dev`:

```
dev ← added/level-loader ← added/first-level
```

- State it at the top of the PR description: `Stacked on #12`.
- Merge from the bottom up: first the PR closest to `dev`.
- After the base PR is squash-merged into `dev`, retarget the next PR to `dev` and rebase it:
  `git rebase --onto dev added/level-loader added/first-level`

### Versions

A version is a **phase** letter plus `MAJOR.MINOR.PATCH`, written `<phase> <version>`:

| Phase | Letter | Versions | Example |
|---|---|---|---|
| Vertical slice | `S` | `0.x.y` | `S 0.1.0` |
| Alpha | `A` | `0.x.y` | `A 0.4.2` |
| Beta | `B` | `0.x.y` | `B 0.9.0` |
| Gold / release | `G` | `1.x.y` | `G 1.0.0` |

- **Every PR bumps `y` once, inside the same PR** (`package.json` and `package-lock.json`): `S 0.1.0` → `S 0.1.1` → `S 0.1.2`. One PR, one bump, so the version in the game identifies each change.
- **When a season is released, bump `x` and reset `y`**: `S 0.1.7` → `S 0.2.0`. A season is a theme of work; [VERSIONS.md](VERSIONS.md) lists them all.
- Every version is `0.x.y` except Gold, which is `1.x.y`.
- The version lives in `package.json` (`version`, and `phase` for the letter). The game shows it as `<phase> <version>` in small text (`src/app/version.ts`).
- Git tags can't contain spaces, so tags use a dash: `S-0.1.0`.

### Releases

1. On `dev`, bump the version in a PR titled `Bumped - <phase> <version>` (e.g. `Bumped - S 0.24.0`), with the world's base pulled from the server first (`node scripts/worldPull.ts --base-only`, then `biome format`). It also adds the season to [VERSIONS.md](VERSIONS.md) and moves the season's Progress entries to the archive ([DESIGN_GUIDELINES](design/DESIGN_GUIDELINES.md#files-2)).
2. Open a PR from `dev` to `main` titled `Release - <phase> <version>` (e.g. `Release - S 0.1.0`), listing the PRs it includes.
3. Merge it with a **merge commit** (not squash), so `main` and `dev` share history.
4. Tag the merge commit on `main`: `S-0.1.0`.

## Commits

### Format

```
<Type> - <Short description>
```

- **Type**: one of the six [change types](#change-types), capitalized.
- **Description**: short, starts with a capital letter, no trailing period. The whole first line is 72 characters max.
- Separate type and description with space, hyphen, space: ` - `.

The `commit-msg` git hook rejects messages that don't follow this format (see [Lint and git hooks](#lint-and-git-hooks)).

### Examples

```
Added - README and code guidelines
Added - Vite project skeleton
Changed - Player moves faster while running
Fixed - Player could jump while in the air
Removed - Unused placeholder sprites
Refactored - Split input handling out of the game loop
Bumped - Vite to 8.4.0
```

### Commit body (optional)

If the *why* needs explaining, leave a blank line and write it below. Commits made with Claude's help end with the `Co-Authored-By` line that Claude adds.

## Pull Requests

### Title

Exactly the same format as commits: `<Type> - <Short description>`, using the same [change types](#change-types). The only exception is release PRs: `Release - <phase> <version>` (e.g. `Release - S 0.1.0`).

### Target branch

- Normal PRs → `dev`
- Stacked PRs → the branch they're stacked on
- Release PRs → `main`

### Description

The description must let a person, or Claude, know **where** the changes are without opening the diff. Always use this template:

```markdown
## Summary
One or two sentences: what the PR does and why.

## Files
- `src/core/player.ts` — added `jump()` and the `JUMP_VELOCITY` constant
- `src/game/input.ts` — Space key dispatches the jump

## Key symbols
`jump`, `JUMP_VELOCITY`

## How to test
1. `npm run dev`
2. Press Space: the player jumps

## Notes
Decisions, limitations or follow-ups (optional).
```

Description rules:
- **Files**: full paths from the repo root, one per line, with what changed in each.
- **Key symbols**: exact names of classes, functions, constants or asset keys added or changed, so they can be searched directly in the code.
- **How to test**: concrete steps anyone can follow.
- Stacked PRs start with `Stacked on #<number>`.

### Before opening a PR

- [ ] `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass with no errors
- [ ] The game opens with `npm run dev` and the change works; visible changes are also checked in the browser with Playwright
- [ ] The patch version is bumped once (`package.json` and `package-lock.json`)
- [ ] The PR does exactly one thing
- [ ] Title and commits follow the format
- [ ] The PR targets the right branch

### Merging

- Work PRs into `dev` (or into a stack): **squash merge**. Each PR becomes a single commit titled with the PR title, so `dev`'s history is a clean list of changes, one per PR.
- Release PRs into `main`: **merge commit**.
- Delete the work branch after merging.

## Code style

### Naming

| What | Style | Example |
|---|---|---|
| Classes, types, interfaces | `PascalCase` | `CharacterSheet`, `PlayerState` |
| Variables, functions, methods | `camelCase` | `jumpVelocity`, `spawnEnemy()` |
| Global constants | `UPPER_SNAKE_CASE` | `MAX_LIVES` |
| Files containing one class | same as the class | `CharacterSheet.ts` |
| Other code files | `camelCase` | `mathUtils.ts` |
| Assets | `kebab-case` | `player-idle.png`, `jump-sfx.ogg` |
| Asset keys in code | `kebab-case`, same as the file name without extension | `'player-idle'` |

### No comments

Code has **no comments** of any kind (`//`, `/* */`, `/** */`). Code explains itself through clear names: extract a well-named function, variable or constant instead of writing a comment. Explanations that matter go in the PR description.

`npm run lint` and the pre-commit hook reject any comment in TypeScript files (`scripts/check-no-comments.ts`).

### TypeScript

- **TypeScript only.** No `.js`, `.mjs`, `.cjs` or `.jsx` files: code, scripts and config files are all `.ts` (or JSON when a tool only supports JSON). The pre-commit hook rejects JavaScript files.
- `strict` always on. Avoid `any`; if there's no way around it, explain why in the PR description.
- Prefer `const`; use `let` only when the value changes.
- One Phaser scene per file, in `src/game/`.
- Tunable game values (speeds, lives, timers) go in named constants, not as magic numbers inside the code.
- Code is organized by systems: each system lives in its own folder or file, so a new system is a new module instead of edits all over the code (see `ARCHITECTURE.md`).

### Lint and git hooks

[Biome](https://biomejs.dev) lints and formats the code (config in `biome.json`): 2 spaces, single quotes, semicolons, line width 100, imports sorted.

| Command | What it does |
|---|---|
| `npm run lint` | Reports lint and formatting problems, and any code comment |
| `npm run lint:fix` | Fixes everything Biome can fix automatically (comments must be removed by hand) |
| `npm run typecheck` | Type-checks the game and tests (`tsconfig.json`) and the scripts (`scripts/tsconfig.json`) |

Git hooks run automatically, with no AI involved. They're installed by `npm install` (run it again after pulling a change to the hooks, or `npx simple-git-hooks` for the hooks alone); check that `.git/hooks/` has all four:

| Hook | What it checks |
|---|---|
| `pre-commit` | Rejects commits on `dev` and `main`. On staged files: rejects JavaScript files, rejects code comments, runs Biome with auto-fix. Then type-checks the project |
| `pre-merge-commit` | Rejects local merges into `dev` and `main` |
| `commit-msg` | The first line follows `<Type> - <Short description>` (`scripts/check-commit-msg.ts`) |
| `pre-push` | Rejects pushing to `dev` and `main` (`scripts/check-protected-branch.ts`) |

If a hook fails, the commit or push is cancelled: fix the problem and try again. Don't skip hooks.

`dev` and `main` only change through PRs merged on GitHub, which the local hooks don't affect. Updating them with `git pull` still works.

Recommended: install the Biome extension for VS Code to see problems and format on save.

## Assets and licenses

- Only use assets whose license allows commercial use (CC0, CC BY, CC BY-SA, or our own; for fonts, SIL OFL or Apache 2.0). The one exception is the 2-Minute Tabletop map art, under CC BY-NC 4.0 while the game is free ([CREDITS.md](CREDITS.md)).
- Every third-party asset is listed in `CREDITS.md` with author, link and license.
- **Every picture that needs attribution shows its credit in the game, under the picture itself**, as a footnote with the author, the license and a link to the source. The credit in `CREDITS.md` is not enough on its own.
- A CC BY-SA asset keeps its license: the copy that ships (resized or cropped) stays CC BY-SA, which is why the credit names the license. It doesn't put the game under that license, but it does mean the asset can't be made private or relicensed.
- Text copied from a source carries that source's license too. Wikipedia prose is CC BY-SA, so write your own sentences from the facts instead of pasting them.
- Never load resources from the internet at runtime (CDNs, remote fonts): everything ships inside the project, so the game works offline and on every store.
