import { describe, expect, it } from 'vitest';
import {
  basicCore,
  type CharacterDraft,
  characterProblems,
} from '../../../src/core/character/newCharacter.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const DRAFT: CharacterDraft = { name: ' Pau ', passives: 6, weapons: 2, bank: 4 };
const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

describe('new characters (Mechanics 3.5)', () => {
  it('starts with the basic core in place and the chosen empty slots, and is shown', () => {
    const state = reduce(master(), { type: 'createCharacter', character: DRAFT });
    expect(state.selected).toBe('character_2');
    expect(state.characters.character_2).toEqual({
      id: 'character_2',
      name: 'Pau',
      core: { kind: 'gem', gem: 'core' },
      passives: [null, null, null, null, null, null],
      weapons: [null, null],
      skills: [],
      bank: [null, null, null, null],
      wounds: 0,
    });
  });

  it('picks the commonest core gem as the basic core', () => {
    const state = master();
    const core = state.gems.core;
    if (!core) {
      throw new Error('no core');
    }
    const rare = { ...core, id: 'rare_core', name: 'A', rarity: 5 };
    expect(basicCore({ ...state, gems: { ...state.gems, rare_core: rare } })?.id).toBe('core');
    expect(basicCore({ ...state, gems: {} })).toBeUndefined();
  });

  it('is only made by the master, with a name and sensible slot counts', () => {
    const player = testCampaign();
    expect(reduce(player, { type: 'createCharacter', character: DRAFT })).toBe(player);
    expect(characterProblems({ ...DRAFT, name: ' ' })).toEqual(['name_missing']);
    expect(characterProblems({ ...DRAFT, bank: 13 })).toEqual(['value_out_of_range']);
    expect(characterProblems({ ...DRAFT, weapons: -1 })).toEqual(['value_out_of_range']);
  });
});

describe('choosing a character (Screens 3.1)', () => {
  it('shows another character of the party, and ignores unknown ones', () => {
    const two = reduce(master(), { type: 'createCharacter', character: DRAFT });
    expect(reduce(two, { type: 'selectCharacter', id: HERO }).selected).toBe(HERO);
    expect(reduce(two, { type: 'selectCharacter', id: 'nobody' })).toBe(two);
  });
});
