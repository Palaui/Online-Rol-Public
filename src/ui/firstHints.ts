import { type TextKey, text } from '../content/text/texts.ts';
import { isDown } from '../core/fight/fight.ts';
import { inRestRoom } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import type { GameState } from '../core/state/gameState.ts';
import { fightsOn } from '../core/state/roam.ts';
import { element, textButton } from './dom.ts';

export interface HintView {
  readonly world: boolean;
  readonly local: boolean;
  readonly sheet: boolean;
  readonly book: boolean;
}

interface FirstHint {
  readonly id: string;
  readonly due: (state: GameState, view: HintView) => boolean;
}

const HOME_MAPS = 'map_vein_home';

function leavesFoesBehind(state: GameState): boolean {
  const fight = state.fight;
  return (
    fight?.leaving !== undefined &&
    fightsOn(state, fight.map) &&
    fight.fighters.some((each) => each.side === 'foes' && !isDown(state, each))
  );
}

function nearRest(state: GameState): boolean {
  const fight = state.fight;
  const map = fight ? state.maps[fight.map] : undefined;
  return (
    fight?.exploring === true &&
    map !== undefined &&
    fight.fighters.some((each) => each.side === 'party' && inRestRoom(map, each.tile))
  );
}

function bankFull(state: GameState): boolean {
  const own = state.characters[state.selected];
  return own !== undefined && !own.creating && own.bank.length > 0 && !own.bank.includes(null);
}

const FIRST_HINTS: readonly FirstHint[] = [
  { id: 'bank_full', due: (state) => bankFull(state) },
  { id: 'rest_room', due: (state, view) => view.local && nearRest(state) },
  { id: 'leave', due: (state, view) => view.local && leavesFoesBehind(state) },
  { id: 'found', due: (state) => state.spoils.length > 0 },
  { id: 'fight', due: (state, view) => view.local && state.fight?.exploring === false },
  {
    id: 'home',
    due: (state, view) => view.local && (state.fight?.map.startsWith(HOME_MAPS) ?? false),
  },
  { id: 'explore', due: (state, view) => view.local && state.fight?.exploring === true },
  { id: 'sheet', due: (_, view) => view.sheet },
  { id: 'book', due: (_, view) => view.book },
  {
    id: 'quest',
    due: (state, view) =>
      view.world && Object.values(state.questLog).some((status) => status === 'active'),
  },
  { id: 'world', due: (_, view) => view.world },
];

export function hintDue(state: GameState, view: HintView, seen: readonly string[]): string | null {
  if (state.profile === 'master' && state.playMode === 'role') {
    return null;
  }
  return FIRST_HINTS.find((hint) => !seen.includes(hint.id) && hint.due(state, view))?.id ?? null;
}

export function renderFirstHint(brush: Brush, state: GameState, view: HintView): HTMLElement[] {
  const seen = brush.get().hintsSeen;
  const id = hintDue(state, view, seen);
  if (!id) {
    return [];
  }
  return [
    element('section', 'first-hint', [
      element('strong', 'first-hint__title', [text(`hint_${id}_title` as TextKey)]),
      element('p', 'first-hint__body', [text(`hint_${id}` as TextKey)]),
      element('div', 'first-hint__actions', [
        textButton('text-button text-button--primary', text('hint_ok'), () =>
          brush.set({ hintsSeen: [...brush.get().hintsSeen, id] }),
        ),
      ]),
    ]),
  ];
}
