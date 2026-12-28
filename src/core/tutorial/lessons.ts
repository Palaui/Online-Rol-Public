import { voters } from '../decisions/decisions.ts';
import { promptsOf, withPrompt } from '../quests/prompts.ts';
import { questStatus } from '../quests/quests.ts';
import { ticked } from '../quests/steps.ts';
import type { GameState } from '../state/gameState.ts';
import { wasBeaten } from '../world/progress.ts';
import { closerOf, EVERYONE, MASTER_SEEN } from './seenBy.ts';

export const FIRST_QUEST = 'quest_goat_meadow';
export const TEACHER = { map: 'map_riudarenes_market', person: 'person_innkeeper' } as const;
const MEADOW = 'map_goat_meadow';
const MEADOW_PLACE = 'place_goat_meadow';
const GOATS = 'monster_wild_goat';
const PROMPT = 'tutorial';

export interface Tutorial {
  readonly on: boolean;
  readonly seen: Readonly<Record<string, readonly string[]>>;
}

export type TutorialAction = {
  readonly type: 'lessonSeen';
  readonly lesson: string;
  readonly character?: string;
};

interface Lesson {
  readonly id: string;
  readonly due: (state: GameState) => boolean;
}

const goatsGone = (state: GameState) =>
  wasBeaten(state, GOATS) || ticked(state, FIRST_QUEST).includes('goats');

const LESSONS: readonly Lesson[] = [
  { id: 'loot', due: (state) => state.spoils.length > 0 },
  {
    id: 'fight',
    due: (state) => state.fight?.map === MEADOW && state.fight.exploring !== true,
  },
  {
    id: 'explore',
    due: (state) => state.fight?.map === MEADOW && state.fight.exploring === true,
  },
  {
    id: 'travel',
    due: (state) =>
      state.fight === null && state.journey.place !== MEADOW_PLACE && !goatsGone(state),
  },
  {
    id: 'handin',
    due: (state) => state.fight === null && goatsGone(state),
  },
];

function lessonDone(state: GameState, id: string): boolean {
  const seen = state.tutorial?.seen[id] ?? [];
  return seen.includes(EVERYONE) || voters(state).every((character) => seen.includes(character));
}

export function lessonDue(state: GameState, viewer: string | null): string | null {
  const tutorial = state.tutorial;
  if (!tutorial?.on || questStatus(state, FIRST_QUEST) !== 'active') {
    return null;
  }
  const lesson = LESSONS.find(
    (each) =>
      each.due(state) &&
      !lessonDone(state, each.id) &&
      !(tutorial.seen[each.id] ?? []).includes(viewer ?? MASTER_SEEN),
  );
  return lesson?.id ?? null;
}

export function withTutorialOffer(before: GameState, after: GameState): GameState {
  const started =
    questStatus(before, FIRST_QUEST) === null && questStatus(after, FIRST_QUEST) === 'active';
  if (!started || after.tutorial !== undefined) {
    return after;
  }
  return after.playMode === 'videogame'
    ? { ...after, tutorial: { on: true, seen: {} } }
    : withPrompt(after, { id: PROMPT, kind: 'tutorial' });
}

export function answerTutorialPrompt(
  state: GameState,
  id: string,
  accept: boolean,
): GameState | null {
  const prompt = promptsOf(state).find((each) => each.id === id);
  if (prompt?.kind !== 'tutorial') {
    return null;
  }
  if (state.profile !== 'master') {
    return state;
  }
  return {
    ...state,
    prompts: promptsOf(state).filter((each) => each.id !== id),
    tutorial: { on: accept, seen: {} },
  };
}

export function reduceTutorial(state: GameState, action: TutorialAction): GameState {
  const tutorial = state.tutorial;
  const who = action.character ?? closerOf(state);
  if (!tutorial?.on || who === null || !LESSONS.some((lesson) => lesson.id === action.lesson)) {
    return state;
  }
  if (who !== EVERYONE && who !== MASTER_SEEN && !voters(state).includes(who)) {
    return state;
  }
  const seen = tutorial.seen[action.lesson] ?? [];
  return seen.includes(who)
    ? state
    : {
        ...state,
        tutorial: { ...tutorial, seen: { ...tutorial.seen, [action.lesson]: [...seen, who] } },
      };
}
