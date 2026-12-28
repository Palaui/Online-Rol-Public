import { describe, expect, it } from 'vitest';
import { withWorldOf } from '../../../src/core/online/sharedWorld.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const SWORD = 'weapon_short_sword';

function holding(state: GameState, slots: number): GameState {
  const [id, being] = Object.entries(state.characters)[0] ?? [];
  const weapon = state.weapons[SWORD];
  if (!id || !being || !weapon) {
    throw new Error('nobody');
  }
  const gems = [{ kind: 'gem', gem: 'gem_skill_thrust' } as const, ...Array(slots - 1).fill(null)];
  return {
    ...state,
    weapons: { ...state.weapons, [SWORD]: { ...weapon, gemSlots: slots } },
    characters: {
      ...state.characters,
      [id]: { ...being, bank: [{ kind: 'weapon', weapon: SWORD, gems }, ...being.bank.slice(1)] },
    },
  };
}

describe('a world that gives a weapon more slots (answer 866 A)', () => {
  it('grows the weapons the party already holds, keeping their gems', () => {
    const fresh = startedCampaign();
    const before = holding(fresh, 2);
    const after = withWorldOf(before, fresh);
    const held = Object.values(after.characters)[0]?.bank[0];
    expect(held).toEqual({
      kind: 'weapon',
      weapon: SWORD,
      gems: [{ kind: 'gem', gem: 'gem_skill_thrust' }, null, null],
    });
  });

  it('never cuts a weapon that the world gives fewer slots', () => {
    const fresh = startedCampaign();
    const before = holding(fresh, 4);
    const after = withWorldOf(before, fresh);
    const held = Object.values(after.characters)[0]?.bank[0];
    expect(held?.kind === 'weapon' && held.gems.length).toBe(4);
  });
});
