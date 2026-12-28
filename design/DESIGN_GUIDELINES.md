# Design Guidelines

How the design documents are organized, how to write them, and how **Concepts**, **GDD** and **Progress** connect.

```
design/
├── DESIGN_GUIDELINES.md   This file
├── Concepts/              Ideas being explored, not decided yet
├── GDD/                   What the game should be
├── Playtests/             Plans for playtests: what we look for and how
└── Progress/              What is done, how, and what we decided
```

- **Concepts** are sketches of ideas we're considering. Nothing in them is a commitment.
- **GDD** describes the game we want. It changes when the design changes.
- **Progress** records what actually happened: what was built, how, what changed along the way and why. It's append-only.
- **Playtests** are plans for a playtest, one file per run day (`PLAYTEST_<Scope>_<date>.md`): goals, runs, what to look for and the report template. Their outcome goes to Progress.

## Languages

**Every design document is in English only:** Concepts, GDD, Progress and this guidelines file. The game's own texts are in Catalan (`src/content/text/`), as [Screens 1.1](GDD/GDD_Screens_General.md#11-language) says; the design documents stay in English.

## Concepts

### Files

One document per idea, named `CONCEPT_<Name>.md` (e.g. `CONCEPT_VisualNovel.md`). `CONCEPTS_Index.md` lists every concept with its status: the open ones, and the accepted ones, which live in `done/`.

Concepts are free-form: no permanent numbering and no Progress entries. They can be rewritten as often as needed.

### Statuses

| Status | Meaning |
|---|---|
| `Exploring` | Being sketched and discussed |
| `Accepted` | Chosen: its content has moved to the GDD |
| `Parked` | Not now, maybe later |
| `Discarded` | Won't be done; keep the reason |

Concepts are never deleted, so we remember what we tried and why it was dropped.

### Template

```markdown
# Concept: <Name>

Status: `Exploring` · Started: YYYY-MM-DD

## Idea
Two or three sentences: what the player does and why it's fun.

## Inspirations
Games or works it's based on, and what we take from each.

## Core loop
What the player does over and over.

## Why it fits us
Team, tools, platforms, scope.

## Risks
What could make it hard or not worth it.

## Open questions
Numbered list; answers are written below each question as they come.
```

Add or remove sections as the idea needs; the template is a starting point.

### From concept to GDD

When a concept is chosen:

1. Move its content into the GDD documents, as numbered sections.
2. Set the concept's status to `Accepted`, link the GDD documents it went into, and move it to `design/Concepts/done/`, under *Done* in `CONCEPTS_Index.md`.
3. Add a `Decided` entry to `PROGRESS_General.md` with the decision and the reason.

## GDD

### Files

One document per area, all prefixed with `GDD_`. `GDD_Index.md` is the entry point and lists every other document.

| Document | Reference name | Covers |
|---|---|---|
| `GDD_Index.md` | `Index` | Overview, document list, glossary |
| `GDD_Vision.md` | `Vision` | Pitch, pillars, audience, platforms, scope |
| `GDD_Mechanics.md` | `Mechanics` | Core loop, controls, rules, systems |
| `GDD_Content.md` | `Content` | Characters, levels or cases, items, progression, difficulty |
| `GDD_Screens.md` | `Screens` | Screen flow, menus, HUD, UI/UX |
| `GDD_ArtAndAudio.md` | `ArtAndAudio` | Visual style, animation, music, sound effects |
| `GDD_Platforms.md` | `Platforms` | Web, mobile, desktop stores and web portals specifics |

New documents follow the same pattern (`GDD_<Name>.md`) and must be added to `GDD_Index` and to this table, with a matching Progress file.

### Splitting documents

**Readable documents beat complete ones.** When a document or section gets long or hard to scan, split it. There's no fixed limit: if you have to scroll a lot to find something, it's time.

How to split a section into its own document:

1. Move the section to a new file named after its parent: `GDD_<Parent>_<Section>.md`. For example, if `Content 1. Characters` grows, it becomes `GDD_Content_Characters.md`.
2. **Keep the original numbers and reference name.** The moved sections are still `Content 1.1`, `Content 1.2`... so every existing reference and Progress entry stays valid. Only the file that contains them changes.
3. Leave the heading in the parent document with a link: `## 1. Characters` → `Moved to [GDD_Content_Characters](GDD_Content_Characters.md).`
4. Add the new document to `GDD_Index`, indented under its parent.

Split documents can be split again the same way when needed (`GDD_Content_Characters_Enemies.md` still holds `Content 1.4.x`).

Progress files can be split the same way if they get long (`PROGRESS_Content_Characters.md`), but usually one Progress file per top-level area is enough.

### Section numbering

Every section has a number. A section is referenced as `<Reference name> <number>`:

```markdown
## 1. Movement
### 1.1 Walk
### 1.2 Jump
```

→ `Mechanics 1.2` is the jump.

Rules:
- **Numbers are permanent.** Once a section exists, its number never changes, even if sections around it are removed. New sections get the next free number.
- **Don't delete sections that have Progress entries.** Mark them instead: `### 1.3 Double jump ~~(dropped)~~` and add a `Dropped` entry in Progress.
- Two levels of numbering (`1.2`) are usually enough. Use a third (`1.2.1`) only for long sections.
- Write in present tense, describing the game as it should be: "The player jumps when tapping", not "We will add a jump".
- Keep it short: bullet points, tables and small sketches over long paragraphs.

## Progress

### Files

Progress has one file per GDD document, with the same name and the `PROGRESS_` prefix, plus one file for decisions that affect more than one area:

| Progress file | Tracks |
|---|---|
| `PROGRESS_Vision.md` | `GDD_Vision.md` |
| `PROGRESS_Mechanics.md` | `GDD_Mechanics.md` |
| `PROGRESS_Content.md` | `GDD_Content.md` |
| `PROGRESS_Screens.md` | `GDD_Screens.md` |
| `PROGRESS_ArtAndAudio.md` | `GDD_ArtAndAudio.md` |
| `PROGRESS_Platforms.md` | `GDD_Platforms.md` |
| `PROGRESS_General.md` | Cross-cutting decisions and milestones |

These files hold the **current season** only. When a season is released, its entries move to `design/Progress/archive/PROGRESS_S<NN>.md`, one file per season with a section per area (newest first in each), listed in `archive/README.md` with the season's theme from [VERSIONS.md](../VERSIONS.md). An entry belongs to the season its PR shipped in: everything after the previous season's version bump, up to its own.

### Entry format

Each entry is a short snippet. **Newest entries go at the top.**

```markdown
- **2026-10-20 · Mechanics 1.2 · Completed** · #14
  - Changes: jump height reduced from 3 to 2.5 tiles; coyote time of 0.1 s added
  - Observations: feels better on mobile with a short tap; long press still needs tuning
```

| Part | Required | Content |
|---|---|---|
| Date | Yes | `YYYY-MM-DD` |
| Reference | Yes | GDD reference (`Mechanics 1.2`), or `General` for cross-cutting entries |
| Status | Yes | One of the statuses below |
| PR | When there is one | `#<number>` of the PR that did the work |
| Changes | When the result differs from the GDD | What changed compared to the GDD, and why if it isn't obvious |
| Observations | Optional | Anything worth remembering: feelings from playtests, known issues, ideas |

Keep each line to one sentence. If an entry needs more than a few lines, the details belong in the GDD or in the PR description.

### Statuses

| Status | Meaning |
|---|---|
| `Started` | Work on the section has begun |
| `Completed` | The section is implemented as described in the GDD (with the listed changes) |
| `Changed` | Something already completed was modified |
| `Decided` | A design decision was made; write the decision and the reason |
| `Dropped` | The section won't be done; write the reason |
| `Blocked` | Can't continue; write what's blocking it |

### Decisions

Decisions use the `Decided` status. Put them in the area's Progress file, or in `PROGRESS_General.md` if they affect several areas:

```markdown
- **2026-10-15 · General · Decided**
  - Decision: portrait orientation only
  - Reason: most YouTube Playables and mobile sessions are one-handed
```

## How GDD and Progress stay in sync

1. **Before building:** the GDD section exists and has a number.
2. **While building:** the PR description lists the GDD references it works on.
3. **When merging:** the same PR adds the Progress entry. If the result differs from the GDD, the PR also updates the GDD section, and the Progress entry lists the changes.
4. **Searching:** a GDD reference like `Mechanics 1.2` finds the design, its Progress history and its PRs with a single search.

The GDD always reflects the current design; Progress explains how we got there.
