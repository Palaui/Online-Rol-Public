import { LONGEST_NAME, nextId } from '../gems/editing.ts';
import type { Gem } from '../gems/gems.ts';
import type { Character, GameState } from '../state/gameState.ts';

export const MOST_STARTING_SLOTS = 12;
export const STARTING_SLOTS = { passives: 6, weapons: 2, bank: 4 } as const;

export interface CharacterDraft {
  readonly name: string;
  readonly passives: number;
  readonly weapons: number;
  readonly bank: number;
}

type CharacterProblem = 'name_missing' | 'name_too_long' | 'value_out_of_range';

export function basicCore(state: GameState): Gem | undefined {
  return Object.values(state.gems)
    .filter((gem) => gem.type === 'core')
    .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))[0];
}

export function characterProblems(draft: CharacterDraft): CharacterProblem[] {
  const name = draft.name.trim();
  const countsFit = [draft.passives, draft.weapons, draft.bank].every(
    (count) => Number.isInteger(count) && count >= 0 && count <= MOST_STARTING_SLOTS,
  );
  return [
    ...(name.length === 0 ? ['name_missing' as const] : []),
    ...(name.length > LONGEST_NAME ? ['name_too_long' as const] : []),
    ...(countsFit ? [] : ['value_out_of_range' as const]),
  ];
}

function empty(count: number): null[] {
  return Array.from({ length: count }, () => null);
}

export function newCharacter(state: GameState, draft: CharacterDraft): Character {
  const core = basicCore(state);
  return {
    id: nextId(state.characters, 'character'),
    name: draft.name.trim(),
    core: core ? { kind: 'gem', gem: core.id } : null,
    passives: empty(draft.passives),
    weapons: empty(draft.weapons),
    skills: [],
    bank: empty(draft.bank),
    wounds: 0,
  };
}
