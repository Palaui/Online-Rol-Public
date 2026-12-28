import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import {
  type GemDraft,
  gemProblems,
  nextId,
  type WeaponDraft,
  weaponProblems,
} from '../../../src/core/gems/editing.ts';
import { PLAIN_SKILL } from '../../../src/core/gems/gems.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, slot, testCampaign } from '../state/testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

const DRAFT: GemDraft = {
  name: '  Ull de falcó ',
  type: 'playerPassive',
  rarity: 3,
  description: 'Veu lluny.',
  bonus: { movement: 1 },
  extractable: true,
  stride: 'walking',
  casts: null,
  family: null,
  evolutions: [],
  skill: PLAIN_SKILL,
};

const SWORD: WeaponDraft = {
  name: 'sword',
  rarity: 1,
  baseAttack: 3,
  armourClassReduction: 0,
  gemSlots: 2,
  range: 1,
  icon: 'sword',
  evolutions: [],
  gems: [],
};

describe('creating content (Mechanics 1.4)', () => {
  it('creates a new gem with a free id and a trimmed name, only as master', () => {
    const state = reduce(master(), { type: 'saveGem', gem: DRAFT });
    expect(state.gems.gem_7).toEqual({ ...DRAFT, id: 'gem_7', name: 'Ull de falcó' });
    const player = testCampaign();
    expect(reduce(player, { type: 'saveGem', gem: DRAFT })).toBe(player);
  });

  it('changes every copy when a gem is edited', () => {
    const state = reduce(master(), {
      type: 'saveGem',
      id: 'tough',
      gem: { ...DRAFT, type: 'playerPassive', bonus: { health: 10 } },
    });
    const hero = state.characters[HERO];
    expect(hero && characterStats(state, hero).health.value).toBe(15);
  });

  it('refuses drafts that break the rules, and changing a gem type', () => {
    const state = master();
    const problemsOf = (change: Partial<GemDraft>, id?: string) =>
      gemProblems(state, { ...DRAFT, ...change }, id);
    expect(problemsOf({})).toEqual([]);
    expect(problemsOf({ name: '   ' })).toEqual(['name_missing']);
    expect(problemsOf({ skill: { ...PLAIN_SKILL, size: 0 } })).toEqual(['value_out_of_range']);
    expect(problemsOf({ skill: { ...PLAIN_SKILL, cooldown: 11 } })).toEqual(['value_out_of_range']);
    expect(
      problemsOf({ skill: { ...PLAIN_SKILL, effect: 'fly' as typeof PLAIN_SKILL.effect } }),
    ).toEqual(['unknown_type']);
    expect(problemsOf({ name: 'x'.repeat(41) })).toEqual(['name_too_long']);
    expect(problemsOf({ rarity: 7 })).toEqual(['rarity_out_of_range']);
    expect(problemsOf({ rarity: 1.5 })).toEqual(['rarity_out_of_range']);
    expect(problemsOf({ bonus: { health: 100 } })).toEqual(['value_out_of_range']);
    const into = (gem: string, from = 1, to = 20) => ({ from, to, gem });
    expect(problemsOf({ evolutions: [into('guard')] })).toEqual([]);
    expect(problemsOf({ evolutions: [into('core')] })).toEqual(['evolution_not_allowed']);
    expect(problemsOf({ evolutions: [into('nope')] })).toEqual(['evolution_not_allowed']);
    expect(problemsOf({ evolutions: [into('tough')] }, 'tough')).toEqual(['evolution_not_allowed']);
    expect(problemsOf({ evolutions: [into('guard', 1, 17), into('tough', 18, 20)] })).toEqual([]);
    expect(problemsOf({ evolutions: [into('guard', 1, 15), into('tough', 18, 20)] })).toEqual([
      'evolution_gaps',
    ]);
    expect(problemsOf({ evolutions: [into('guard', 1, 19)] })).toEqual(['evolution_gaps']);
    expect(problemsOf({ type: 'core' }, 'tough')).toEqual(['type_locked']);
    expect(reduce(state, { type: 'saveGem', gem: { ...DRAFT, name: '' } })).toBe(state);
  });

  it('creates and edits weapons, growing every copy when it gets more gem slots', () => {
    const created = reduce(master(), { type: 'saveWeapon', weapon: { ...SWORD, name: 'Maça' } });
    expect(created.weapons.weapon_2?.name).toBe('Maça');
    const grown = reduce(master(), {
      type: 'saveWeapon',
      id: 'sword',
      weapon: { ...SWORD, gemSlots: 4 },
    });
    expect(grown.characters[HERO]?.weapons[0]?.gems).toEqual([
      { kind: 'gem', gem: 'sharp' },
      null,
      null,
      null,
    ]);
  });

  it('only takes gem slots away from a weapon when they are empty in every copy', () => {
    const state = master();
    expect(weaponProblems(state, { ...SWORD, gemSlots: 0 }, 'sword')).toEqual(['slots_in_use']);
    const shrunk = reduce(state, {
      type: 'saveWeapon',
      id: 'sword',
      weapon: { ...SWORD, gemSlots: 1 },
    });
    expect(shrunk.characters[HERO]?.weapons[0]?.gems).toEqual([{ kind: 'gem', gem: 'sharp' }]);
    const held = reduce(state, { type: 'touchSlot', slot: slot('weapons', 0) });
    expect(weaponProblems(held, { ...SWORD, gemSlots: 0 }, 'sword')).toEqual(['slots_in_use']);
    expect(weaponProblems(state, { ...SWORD, baseAttack: -1 })).toEqual(['value_out_of_range']);
    expect(weaponProblems(state, { ...SWORD, gems: ['spin', 'sharp'], gemSlots: 2 })).toEqual([]);
    expect(weaponProblems(state, { ...SWORD, gems: ['spin', 'sharp'], gemSlots: 1 })).toEqual([
      'unknown_skill',
    ]);
    expect(weaponProblems(state, { ...SWORD, gems: ['tough'] })).toEqual(['unknown_skill']);
    const into = (weapon: string, from = 1, to = 20) => ({ from, to, weapon });
    expect(weaponProblems(state, { ...SWORD, evolutions: [into('sword')] })).toEqual([]);
    expect(weaponProblems(state, { ...SWORD, evolutions: [into('sword')] }, 'sword')).toEqual([
      'evolution_not_allowed',
    ]);
    expect(weaponProblems(state, { ...SWORD, evolutions: [into('sword', 1, 12)] })).toEqual([
      'evolution_gaps',
    ]);
  });

  it('finds an id nobody uses', () => {
    expect(nextId({ gem_1: 1, gem_3: 1 }, 'gem')).toBe('gem_4');
    expect(nextId({ gem_3: 1, gem_2: 1 }, 'gem')).toBe('gem_4');
    expect(nextId({}, 'weapon')).toBe('weapon_1');
  });
});
