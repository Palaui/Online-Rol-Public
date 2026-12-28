import { describe, expect, it } from 'vitest';
import { mergeCost } from '../../../src/core/gems/gems.ts';
import { mergePlan } from '../../../src/core/gems/merging.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

function campaign(bank: Character['bank'], rarity = 1): GameState {
  const state = testCampaign();
  const hero = state.characters[HERO];
  const guard = state.gems.guard;
  if (!hero || !guard) {
    throw new Error('missing test data');
  }
  return {
    ...state,
    gems: {
      ...state.gems,
      guard: { ...guard, evolutions: [{ from: 1, to: 20, gem: 'tough' }], rarity },
    },
    characters: {
      [HERO]: { ...hero, bank: bank.map((piece) => (piece?.kind === 'device' ? null : piece)) },
    },
    devices: bank.flatMap((piece) => (piece?.kind === 'device' ? [piece.copies] : [])),
  };
}

const guard = { kind: 'gem', gem: 'guard' } as const;
const inBank = (index: number) => ({ area: 'bank', index }) as const;
const merge = (slots: number[], face = 10) =>
  ({
    type: 'merge',
    character: HERO,
    slots: slots.map(inBank),
    face,
    at: 1,
    reason: 'Fusió',
  }) as const;
const device = (copies: number) => ({ kind: 'device', copies }) as const;

describe('merging (Mechanics 4.3)', () => {
  it('turns the chosen copies into one evolution in the first of their slots', () => {
    const state = campaign([null, guard, device(2), guard]);
    const after = reduce(state, merge([3, 1]));
    expect(after.characters[HERO]?.bank).toEqual([null, { kind: 'gem', gem: 'tough' }, null, null]);
    expect(after.devices).toEqual([2]);
  });

  it('needs identical bank gems, an evolution, the right count and a device of that count', () => {
    const plan = (bank: Character['bank'], slots: number[], rarity = 1) => {
      const state = campaign(bank, rarity);
      const hero = state.characters[HERO];
      return hero && mergePlan(state, hero, slots.map(inBank));
    };
    expect(plan([guard, guard, device(2)], [])).toBe('pick_gems');
    expect(plan([guard, device(2)], [0, 1])).toBe('pick_gems');
    expect(plan([guard, { kind: 'gem', gem: 'tough' }, device(2)], [0, 1])).toBe('not_same_gem');
    expect(plan([guard, guard, device(2)], [0, 0])).toBe('not_same_gem');
    expect(
      plan([{ kind: 'gem', gem: 'coin' }, { kind: 'gem', gem: 'coin' }, device(2)], [0, 1]),
    ).toBe('no_evolution');
    expect(plan([guard, guard, guard, device(3)], [0, 1], 2)).toBe('wrong_count');
    expect(plan([guard, guard, device(3)], [0, 1])).toBe('no_device');
    expect(typeof plan([guard, guard, guard, device(3)], [0, 1, 2], 2)).toBe('object');
    expect(plan([guard, guard, guard, guard, device(4)], [0, 1, 2, 3], 6)).toBe('no_evolution');
  });

  it('leaves the bank alone when the merge is not allowed, and the device stays', () => {
    const state = campaign([guard, guard, null]);
    expect(reduce(state, merge([0, 1]))).toBe(state);
  });
});

describe('merge costs by rarity (Mechanics 4.3)', () => {
  it('takes 2 whites or greens, 3 blues or purples, 4 oranges, 5 golds, and teal never merges', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((rarity) => mergeCost(rarity))).toEqual([
      2,
      2,
      3,
      3,
      4,
      5,
      null,
    ]);
  });
});

describe('merging equipped pieces (Mechanics 4.3)', () => {
  it('takes copies from the slots too, and the result stays equipped', () => {
    const state = campaign([guard, null, device(2)]);
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('missing hero');
    }
    const equipped = {
      ...state,
      characters: { [HERO]: { ...hero, passives: [guard, null] } },
    } as GameState;
    const after = reduce(equipped, {
      type: 'merge',
      character: HERO,
      slots: [inBank(0), { area: 'passives', index: 0 }],
      face: 3,
      at: 1,
      reason: 'Fusió',
    });
    expect(after.characters[HERO]?.passives).toEqual([{ kind: 'gem', gem: 'tough' }, null]);
    expect(after.characters[HERO]?.bank).toEqual([null, null, null]);
  });

  it('never takes the core or a fixed weapon gem from a player', () => {
    const state = campaign([guard, null, device(2)]);
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('missing hero');
    }
    expect(mergePlan(state, hero, [inBank(0), { area: 'core', index: 0 }])).toBe('pick_gems');
  });
});

describe('merging by a d20 (Mechanics 4.3)', () => {
  function divergent(): GameState {
    const state = campaign([guard, guard, device(2)]);
    const gem = state.gems.guard;
    if (!gem) {
      throw new Error('missing guard');
    }
    const evolutions = [
      { from: 1, to: 17, gem: 'tough' },
      { from: 18, to: 20, gem: 'sharp' },
    ];
    return { ...state, gems: { ...state.gems, guard: { ...gem, evolutions } } };
  }

  it('gives what the d20 lands on, and writes the roll down', () => {
    const low = reduce(divergent(), merge([0, 1], 9));
    expect(low.characters[HERO]?.bank[0]).toEqual({ kind: 'gem', gem: 'tough' });
    expect(low.rolls.map((roll) => [roll.reason, roll.faces[0]])).toEqual([['Fusió', 9]]);
    const high = reduce(divergent(), merge([0, 1], 19));
    expect(high.characters[HERO]?.bank[0]).toEqual({ kind: 'gem', gem: 'sharp' });
  });

  it('rolls nothing when only one gem can come out', () => {
    const state = campaign([guard, guard, device(2)]);
    expect(reduce(state, merge([0, 1])).rolls).toEqual([]);
  });

  it('closes the gap when one of the outcomes is deleted', () => {
    const state = { ...divergent(), profile: 'master' as const };
    const gone = reduce({ ...state, characters: {} }, { type: 'deleteGem', id: 'sharp' });
    expect(gone.gems.guard?.evolutions).toEqual([{ from: 1, to: 20, gem: 'tough' }]);
  });
});

describe('merging weapons (Mechanics 4.3)', () => {
  function forge(): GameState {
    const state = campaign([]);
    const sword = state.weapons.sword;
    const hero = state.characters[HERO];
    if (!sword || !hero) {
      throw new Error('missing sword');
    }
    const armed = { kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'sharp' }, null] };
    return {
      ...state,
      weapons: {
        sword: {
          ...sword,
          evolutions: [
            { from: 1, to: 16, weapon: 'blade' },
            { from: 17, to: 20, weapon: 'saber' },
          ],
        },
        blade: { ...sword, id: 'blade', name: 'Blade', rarity: 2, gems: ['spin'] },
        saber: { ...sword, id: 'saber', name: 'Saber', rarity: 2, gems: ['spin', 'sharp'] },
      },
      characters: {
        [HERO]: { ...hero, bank: [armed, null, { ...armed, gems: [null, null] }] },
      },
      devices: [2],
    } as GameState;
  }

  it('makes the evolution with its own gems, and the old gems are lost', () => {
    const low = reduce(forge(), merge([0, 2], 4));
    expect(low.characters[HERO]?.bank).toEqual([
      { kind: 'weapon', weapon: 'blade', gems: [{ kind: 'gem', gem: 'spin' }, null] },
      null,
      null,
    ]);
    const lucky = reduce(forge(), merge([0, 2], 18));
    expect(lucky.characters[HERO]?.bank[0]).toEqual({
      kind: 'weapon',
      weapon: 'saber',
      gems: [
        { kind: 'gem', gem: 'spin' },
        { kind: 'gem', gem: 'sharp' },
      ],
    });
    expect(lucky.rolls.map((roll) => roll.faces[0])).toEqual([18]);
  });

  it('needs the same weapon, the copies of its rarity and the device', () => {
    const state = forge();
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('missing hero');
    }
    expect(mergePlan(state, hero, [inBank(0)])).toBe('wrong_count');
    expect(mergePlan({ ...state, devices: [3] }, hero, [inBank(0), inBank(2)])).toBe('no_device');
    const mixed = { ...hero, bank: [hero.bank[0] ?? null, guard] };
    expect(mergePlan(state, mixed, [inBank(0), inBank(1)])).toBe('not_same_gem');
  });

  it('closes the gap when one of the outcomes is deleted', () => {
    const state = { ...forge(), profile: 'master' as const, characters: {} };
    const gone = reduce(state, { type: 'deleteWeapon', id: 'saber' });
    expect(gone.weapons.sword?.evolutions).toEqual([{ from: 1, to: 20, weapon: 'blade' }]);
    const noSpin = reduce(gone, { type: 'deleteGem', id: 'spin' });
    expect(noSpin.weapons.blade?.gems).toEqual([]);
  });
});
