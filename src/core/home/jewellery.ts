import type { Look } from '../character/look.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { type FixedGemRef, unfixPrice, weaponAt, withoutGem } from '../state/jewellers.ts';
import { atOwnWardrobe, roomStylesUnlocked } from './bedrooms.ts';
import { homeLevel } from './homeLevels.ts';
import { dustWorth, HIGHEST_DUST, paidDust, stationHere } from './works.ts';

export type JewelleryAction =
  | {
      readonly type: 'unfixAtHome';
      readonly character: string;
      readonly from: FixedGemRef;
    }
  | { readonly type: 'craftLook'; readonly character: string; readonly look: string };

export type JewelleryProblem = 'not_here' | 'level' | 'no_gem' | 'dust' | 'no_room' | 'owned';

const UNFIX_LEVEL = 1;
const LOOK_DUST = 3;
const RARITIES_A_LEVEL = 2;

export function craftLevel(rarity: number): number {
  return Math.floor(rarity / RARITIES_A_LEVEL) + 1;
}

export function craftableLooks(state: GameState): Look[] {
  return Object.values(state.looks)
    .filter((look) => look.craft !== undefined && look.kind !== 'room')
    .sort((a, b) => (a.craft ?? 0) - (b.craft ?? 0) || a.name.localeCompare(b.name, 'ca'));
}

export function craftDust(look: Look): readonly number[] {
  const colour = Math.min(HIGHEST_DUST, look.craft ?? 0);
  return Array.from({ length: colour + 1 }, (_, each) => (each === colour ? LOOK_DUST : 0));
}

function crafted(
  state: GameState,
  character: string,
  id: string,
): { readonly bank: (Piece | null)[]; readonly chest: (Piece | null)[] } | JewelleryProblem {
  const look = state.looks[id];
  const room = look?.kind === 'room';
  const here = room
    ? state.profile === 'master' || atOwnWardrobe(state, character)
    : stationHere(state, character, 'jewellery');
  if (!mayActFor(state, character) || !here) {
    return 'not_here';
  }
  if (look?.craft === undefined) {
    return 'no_gem';
  }
  if (!room && homeLevel(state, 'jewellery') < craftLevel(look.craft)) {
    return 'level';
  }
  if (
    state.home.crafted?.includes(id) ||
    (room && roomStylesUnlocked(state).includes(look.style))
  ) {
    return 'owned';
  }
  return paidDust(state, character, craftDust(look)) ?? 'dust';
}

export function craftProblem(
  state: GameState,
  character: string,
  look: string,
): JewelleryProblem | null {
  const done = crafted(state, character, look);
  return typeof done === 'string' ? done : null;
}

export function unfixDust(
  state: GameState,
  character: string,
  from: FixedGemRef,
): readonly number[] {
  const being = state.characters[character];
  const gem = being ? weaponAt(being, from)?.gems[from.gem] : undefined;
  const rarity = gem ? (state.gems[gem.gem]?.rarity ?? 0) : 0;
  return being ? dustWorth(rarity, unfixPrice(state, being, from)) : [];
}

interface Unfixed {
  readonly bank: (Piece | null)[];
  readonly chest: (Piece | null)[];
}

type UnfixAction = Extract<JewelleryAction, { readonly type: 'unfixAtHome' }>;

function unfixedAtHome(state: GameState, action: UnfixAction): Unfixed | JewelleryProblem {
  const being = state.characters[action.character];
  if (!being || !mayActFor(state, being.id) || !stationHere(state, being.id, 'jewellery')) {
    return 'not_here';
  }
  if (homeLevel(state, 'jewellery') < UNFIX_LEVEL) {
    return 'level';
  }
  const gem = weaponAt(being, action.from)?.gems[action.from.gem];
  const kind = gem ? state.gems[gem.gem] : undefined;
  if (!gem || kind?.extractable !== false || kind.bound) {
    return 'no_gem';
  }
  const stripped = withoutGem(being, action.from);
  const left = { ...state, characters: { ...state.characters, [being.id]: stripped } };
  const paid = paidDust(left, being.id, unfixDust(state, being.id, action.from));
  if (!paid) {
    return 'dust';
  }
  const free = paid.bank.indexOf(null);
  return free < 0
    ? 'no_room'
    : { bank: paid.bank.map((piece, slot) => (slot === free ? gem : piece)), chest: paid.chest };
}

export function unfixProblem(state: GameState, action: UnfixAction): JewelleryProblem | null {
  const done = unfixedAtHome(state, action);
  return typeof done === 'string' ? done : null;
}

export function reduceJewellery(state: GameState, action: JewelleryAction): GameState {
  if (action.type === 'craftLook') {
    const paid = crafted(state, action.character, action.look);
    const being = state.characters[action.character];
    return typeof paid === 'string' || !being
      ? state
      : {
          ...state,
          chest: paid.chest,
          characters: { ...state.characters, [being.id]: { ...being, bank: paid.bank } },
          home: { ...state.home, crafted: [...(state.home.crafted ?? []), action.look] },
        };
  }
  const done = unfixedAtHome(state, action);
  const being = state.characters[action.character];
  if (typeof done === 'string' || !being) {
    return state;
  }
  const stripped = withoutGem(being, action.from);
  return {
    ...state,
    chest: done.chest,
    characters: { ...state.characters, [being.id]: { ...stripped, bank: done.bank } },
  };
}
