import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('time in a combat (answer 740: each round is 30 seconds)', () => {
  it('moves the clock a minute every two rounds', () => {
    const base: GameState = { ...startedCampaign(), profile: 'master' };
    let state = reduce(base, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: ['character_nil'],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
    });
    const start = state.journey.time;
    const faces = Object.fromEntries((state.fight?.fighters ?? []).map((each) => [each.id, 10]));
    state = reduce(state, { type: 'rollInitiative', faces, at: 0, reason: '' });
    for (let turn = 0; turn < 40 && state.fight && state.fight.round < 5; turn += 1) {
      state = reduce(state, { type: 'endTurn' });
    }
    expect(state.fight?.round).toBe(5);
    expect(state.journey.time - start).toBe(2);
  });
});
