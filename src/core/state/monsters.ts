import { type CharacterLook, monsterLookFits } from '../character/look.ts';
import { basicCore, MOST_STARTING_SLOTS } from '../character/newCharacter.ts';
import { whole } from '../dice/dice.ts';
import { LARGEST_BONUS, LONGEST_NAME, nextId } from '../gems/editing.ts';
import { HIGHEST_RARITY, LOWEST_RARITY, STATS, type StatBonus } from '../gems/gems.ts';
import { type LootTable, lootProblems } from '../loot/loot.ts';
import type { GameState, Monster } from './gameState.ts';

export const LARGEST_CREATURE_SIZE = 2;
export const STARTING_MONSTER_SLOTS = { passives: 0, skills: 1 } as const;

export interface MonsterDraft {
  readonly name: string;
  readonly rarity: number;
  readonly passives: number;
  readonly skills: number;
  readonly family: string | null;
}

interface MonsterDetails {
  readonly name: string;
  readonly rarity: number;
  readonly family: string | null;
  readonly adjust?: StatBonus;
  readonly size?: number;
}

export type MonsterAction =
  | { readonly type: 'createMonster'; readonly monster: MonsterDraft }
  | { readonly type: 'saveMonster'; readonly id: string; readonly details: MonsterDetails }
  | { readonly type: 'duplicateMonster'; readonly id: string; readonly name: string }
  | { readonly type: 'deleteMonster'; readonly id: string }
  | { readonly type: 'viewMonster'; readonly id: string | null }
  | { readonly type: 'saveLoot'; readonly id: string; readonly table: LootTable }
  | { readonly type: 'setMonsterLook'; readonly id: string; readonly look: CharacterLook };

type MonsterProblem = 'name_missing' | 'name_too_long' | 'value_out_of_range';

export function monsterProblems(draft: MonsterDraft): MonsterProblem[] {
  const name = draft.name.trim();
  const fits =
    whole(draft.rarity, LOWEST_RARITY, HIGHEST_RARITY) &&
    whole(draft.passives, 0, MOST_STARTING_SLOTS) &&
    whole(draft.skills, 0, MOST_STARTING_SLOTS);
  return [
    ...(name.length === 0 ? ['name_missing' as const] : []),
    ...(name.length > LONGEST_NAME ? ['name_too_long' as const] : []),
    ...(fits ? [] : ['value_out_of_range' as const]),
  ];
}

function adjustFits(adjust: StatBonus): boolean {
  return Object.entries(adjust).every(
    ([stat, value]) =>
      (STATS as readonly string[]).includes(stat) &&
      whole(value ?? 0, -LARGEST_BONUS, LARGEST_BONUS),
  );
}

function withMonster(state: GameState, monster: Monster): GameState {
  return { ...state, monsters: { ...state.monsters, [monster.id]: monster } };
}

function empty(count: number): null[] {
  return Array.from({ length: count }, () => null);
}

function familyFits(state: GameState, family: string | null): boolean {
  return family === null || family in state.monsterFamilies;
}

function create(state: GameState, draft: MonsterDraft): GameState {
  if (monsterProblems(draft).length > 0 || !familyFits(state, draft.family)) {
    return state;
  }
  const core = basicCore(state);
  const monster: Monster = {
    id: nextId(state.monsters, 'monster'),
    name: draft.name.trim(),
    rarity: draft.rarity,
    family: draft.family,
    core: core ? { kind: 'gem', gem: core.id } : null,
    passives: empty(draft.passives),
    weapons: [],
    skills: empty(draft.skills),
    bank: [],
    wounds: 0,
    adjust: {},
    loot: [],
    size: 1,
  };
  return { ...withMonster(state, monster), viewingMonster: monster.id };
}

function save(state: GameState, id: string, details: MonsterDetails): GameState {
  const monster = state.monsters[id];
  const draft = { ...details, passives: 0, skills: 0 };
  const adjust = details.adjust ?? monster?.adjust ?? {};
  const size = details.size ?? monster?.size ?? 1;
  if (
    !whole(size, 1, LARGEST_CREATURE_SIZE) ||
    !monster ||
    monsterProblems(draft).length > 0 ||
    !familyFits(state, details.family) ||
    !adjustFits(adjust)
  ) {
    return state;
  }
  return withMonster(state, {
    ...monster,
    name: details.name.trim(),
    rarity: details.rarity,
    family: details.family,
    adjust: Object.fromEntries(Object.entries(adjust).filter(([, value]) => value !== 0)),
    size,
  });
}

function duplicate(state: GameState, id: string, name: string): GameState {
  const monster = state.monsters[id];
  if (!monster || name.trim().length === 0 || name.trim().length > LONGEST_NAME) {
    return state;
  }
  const copy = { ...monster, id: nextId(state.monsters, 'monster'), name: name.trim() };
  return { ...withMonster(state, copy), viewingMonster: copy.id };
}

function remove(state: GameState, id: string): GameState {
  if (!(id in state.monsters)) {
    return state;
  }
  const { [id]: _, ...monsters } = state.monsters;
  return {
    ...state,
    monsters,
    viewingMonster: state.viewingMonster === id ? null : state.viewingMonster,
  };
}

export function reduceMonsters(state: GameState, action: MonsterAction): GameState {
  switch (action.type) {
    case 'createMonster':
      return create(state, action.monster);
    case 'saveMonster':
      return save(state, action.id, action.details);
    case 'duplicateMonster':
      return duplicate(state, action.id, action.name);
    case 'deleteMonster':
      return remove(state, action.id);
    case 'saveLoot': {
      const monster = state.monsters[action.id];
      return monster && lootProblems(state, action.table).length === 0
        ? withMonster(state, { ...monster, loot: action.table })
        : state;
    }
    case 'setMonsterLook': {
      const monster = state.monsters[action.id];
      return monster && monsterLookFits(action.look)
        ? withMonster(state, { ...monster, look: action.look })
        : state;
    }
    case 'viewMonster':
      return action.id === null || action.id in state.monsters
        ? { ...state, viewingMonster: action.id }
        : state;
  }
}
