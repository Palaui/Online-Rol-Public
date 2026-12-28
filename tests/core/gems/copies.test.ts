import { describe, expect, it } from 'vitest';
import { gemCopies, weaponCopies } from '../../../src/core/gems/copies.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { slot, testCampaign } from '../state/testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

describe('deleting content (Mechanics 1.4)', () => {
  it('counts copies everywhere: slots, weapons, bank and hand', () => {
    expect(gemCopies(master(), 'sharp')).toBe(1);
    expect(gemCopies(master(), 'coin')).toBe(0);
    const held = reduce(master(), { type: 'touchSlot', slot: slot('weapons', 0) });
    expect(gemCopies(held, 'sharp')).toBe(1);
    expect(weaponCopies(held, 'sword')).toBe(1);
  });

  it('deletes a gem or weapon only when no copy is left, and only as master', () => {
    const deleteCoin: Action = { type: 'deleteGem', id: 'coin' };
    expect(reduce(master(), deleteCoin).gems.coin).toBeUndefined();
    const player = testCampaign();
    expect(reduce(player, deleteCoin)).toBe(player);
    const state = master();
    expect(reduce(state, { type: 'deleteGem', id: 'sharp' })).toBe(state);
    expect(reduce(state, { type: 'deleteWeapon', id: 'sword' })).toBe(state);
    const emptied = reduce(reduce(state, { type: 'touchSlot', slot: slot('weapons', 0) }), {
      type: 'discardHand',
    });
    expect(reduce(emptied, { type: 'deleteWeapon', id: 'sword' }).weapons.sword).toBeUndefined();
  });
});
