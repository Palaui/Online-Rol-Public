import { describe, expect, it } from 'vitest';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { slot, testCampaign } from './testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

describe('merging devices (Mechanics 4.3)', () => {
  it('are given by the master as pieces of 2 to 5', () => {
    const held = reduce(master(), { type: 'takeNew', piece: { kind: 'device', copies: 3 } });
    expect(held.hand).toEqual({ kind: 'device', copies: 3 });
    const state = master();
    expect(reduce(state, { type: 'takeNew', piece: { kind: 'device', copies: 6 } })).toBe(state);
  });

  it('unlock for the whole party when put in a bank, leaving the slot free, and are saved', () => {
    const held = reduce(master(), { type: 'takeNew', piece: { kind: 'device', copies: 2 } });
    for (const target of [slot('passives', 1), slot('weapons', 0), slot('weaponGems', 0, 1)]) {
      expect(reduce(held, { type: 'touchSlot', slot: target })).toBe(held);
    }
    const placed = reduce(held, { type: 'touchSlot', slot: slot('bank', 2) });
    expect(placed.characters.hero?.bank[2]).toBeNull();
    expect(placed.devices).toEqual([2]);
    expect(restoreState(serializeState(placed))).toEqual(placed);
  });

  it('take no room from the spoils, and older saves move them out of the banks', () => {
    const state = master();
    const hero = state.characters.hero;
    if (!hero) {
      throw new Error('no hero');
    }
    const full: GameState = {
      ...state,
      characters: { hero: { ...hero, bank: hero.bank.map(() => ({ kind: 'gem', gem: 'guard' })) } },
      spoils: [{ kind: 'device', copies: 3 }],
    };
    const taken = reduce(full, { type: 'takeSpoil', character: 'hero', index: 0 });
    expect(taken.devices).toEqual([]);
    expect(taken.home.earned).toEqual(['forge:1']);
    expect(taken.spoils).toEqual([]);
    const { devices: _, ...older } = {
      ...state,
      characters: { hero: { ...hero, bank: [{ kind: 'device', copies: 2 }, null] } },
    };
    const upgraded = restoreState(JSON.stringify({ version: 54, state: older }));
    expect(upgraded?.devices).toEqual([2]);
    expect(upgraded?.characters.hero?.bank).toEqual([null, null]);
  });
});
