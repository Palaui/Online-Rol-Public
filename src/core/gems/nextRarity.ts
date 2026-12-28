import type { GameState } from '../state/gameState.ts';
import { nextId } from './editing.ts';
import { copiesToMerge, HIGHEST_RARITY } from './gems.ts';
import { FIRST_FACE, LAST_FACE } from './merging.ts';

export type RarityKind = 'gem' | 'weapon' | 'monster';

export type NextRarityAction = {
  readonly type: 'nextRarity';
  readonly kind: RarityKind;
  readonly id: string;
};

const PREFIX: Readonly<Record<RarityKind, string>> = {
  gem: 'gem',
  weapon: 'weapon',
  monster: 'monster',
};

export function nextRarityId(state: GameState, kind: RarityKind): string {
  const taken = kind === 'gem' ? state.gems : kind === 'weapon' ? state.weapons : state.monsters;
  return nextId(taken, PREFIX[kind]);
}

export function hasNextRarity(state: GameState, kind: RarityKind, id: string): boolean {
  const taken = kind === 'gem' ? state.gems : kind === 'weapon' ? state.weapons : state.monsters;
  const item = taken[id];
  return item !== undefined && item.rarity < HIGHEST_RARITY;
}

function linked<T extends { readonly rarity: number; readonly evolutions: readonly unknown[] }>(
  item: T,
): boolean {
  return item.evolutions.length === 0 && copiesToMerge(item) > 0;
}

export function reduceNextRarity(state: GameState, action: NextRarityAction): GameState {
  if (state.profile !== 'master' || !hasNextRarity(state, action.kind, action.id)) {
    return state;
  }
  const id = nextRarityId(state, action.kind);
  const all = { from: FIRST_FACE, to: LAST_FACE };
  if (action.kind === 'gem') {
    const gem = state.gems[action.id];
    if (!gem) {
      return state;
    }
    const source = linked(gem) ? { ...gem, evolutions: [{ ...all, gem: id }] } : gem;
    const copy = { ...gem, id, rarity: gem.rarity + 1, evolutions: [] };
    return { ...state, gems: { ...state.gems, [gem.id]: source, [id]: copy } };
  }
  if (action.kind === 'weapon') {
    const weapon = state.weapons[action.id];
    if (!weapon) {
      return state;
    }
    const source = linked(weapon) ? { ...weapon, evolutions: [{ ...all, weapon: id }] } : weapon;
    const copy = { ...weapon, id, rarity: weapon.rarity + 1, evolutions: [] };
    return { ...state, weapons: { ...state.weapons, [weapon.id]: source, [id]: copy } };
  }
  const monster = state.monsters[action.id];
  if (!monster) {
    return state;
  }
  const copy = { ...monster, id, rarity: monster.rarity + 1, wounds: 0 };
  return { ...state, monsters: { ...state.monsters, [id]: copy } };
}
