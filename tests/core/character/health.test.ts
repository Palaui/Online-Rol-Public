import { describe, expect, it } from 'vitest';
import { healthOf, isOut } from '../../../src/core/character/health.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

const master = (): GameState => ({ ...testCampaign(), profile: 'master' });
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const hero = (state: GameState) => {
  const found = state.characters[HERO];
  if (!found) {
    throw new Error('missing hero');
  }
  return found;
};

describe('current health (Mechanics 5.5)', () => {
  it('goes down with wounds and back up with healing, between 0 and the maximum', () => {
    const hurt = play(master(), { type: 'hurt', character: HERO, amount: 3 });
    expect(healthOf(hurt, hero(hurt))).toEqual({ current: 5, most: 8 });
    const healed = play(hurt, { type: 'hurt', character: HERO, amount: -10 });
    expect(healthOf(healed, hero(healed)).current).toBe(8);
    const beaten = play(hurt, { type: 'hurt', character: HERO, amount: 50 });
    expect(healthOf(beaten, hero(beaten)).current).toBe(0);
    expect(isOut(beaten, hero(beaten))).toBe(true);
    expect(play(beaten, { type: 'healFully', character: HERO }).characters[HERO]?.wounds).toBe(0);
  });

  it('is only changed by the master', () => {
    const player = testCampaign();
    expect(play(player, { type: 'hurt', character: HERO, amount: 2 })).toBe(player);
  });
});
