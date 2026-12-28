# Claude in Online-Rol

Start with [START_HERE.md](START_HERE.md): what the game is, where it stands, the order to read the docs in and how the work flows. Then, before working: [CODE_GUIDELINES.md](CODE_GUIDELINES.md) (before any branch, commit or PR), [ARCHITECTURE.md](ARCHITECTURE.md) and [design/DESIGN_GUIDELINES.md](design/DESIGN_GUIDELINES.md). The rules below are the short list; the guidelines have the details.

## Language

- Everything in the repo is in English: code, docs, commits, PRs. Design documents (Concepts, GDD, Progress) are English only.
- The game's own texts are in Catalan only, in `src/content/text/` ([Screens 1.1](design/GDD/GDD_Screens_General.md#11-language)).
- Chat in the language the person writes in.

## Code

- TypeScript only, never JavaScript, including scripts and configs.
- No code comments of any kind; lint rejects them. Use clear names instead.
- Code is organized by systems and respects the layers in `ARCHITECTURE.md`.
- Every bug found or scenario worth keeping gets a Vitest test.

## Pull requests

- One PR does one thing. Several small PRs per task are fine; never mix them.
- Make sure the git hooks are installed before the first commit (README, *Git hooks*).
- Always work on a `<type>/<kebab-description>` branch made from `dev`. Check the current branch before every commit: never commit on `dev` or `main`.
- Every PR bumps the patch version once (`package.json` and `package-lock.json`, e.g. `npm version patch --no-git-tag-version`).
- Every PR that implements or changes design adds a Progress entry and updates the GDD in the same PR.
- Before opening a PR, run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`, and check the change in the browser with Playwright when it is visible.
- PRs target `dev` and are squash-merged, deleting the branch.

## Design questions

When a design needs decisions, ask them as a numbered list, each question with at least three options and a ⭐ on the recommended one, so all answers come back in one batch.
