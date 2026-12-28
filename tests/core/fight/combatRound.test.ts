import { describe, expect, it } from 'vitest';
import { combatRound, type Fight } from '../../../src/core/fight/fight.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('the round of each combat (answer 733 A, videogame playtest: a second combat began at «Ronda 11»)', () => {
  it('counts a combat begun while exploring from its own first round', () => {
    const state: GameState = { ...startedCampaign(), profile: 'master' };
    const exploring = reduce(state, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: ['character_nil'],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
      exploring: true,
    });
    const later = { ...exploring, fight: { ...(exploring.fight as Fight), round: 11 } };
    const begun = reduce(later, { type: 'beginCombat' });
    const fight = begun.fight as Fight;
    expect(fight.exploring).toBe(false);
    expect(fight.round).toBe(11);
    expect(combatRound(fight)).toBe(1);
    expect(combatRound({ ...fight, round: 13 })).toBe(3);
    expect(isGameState(begun)).toBe(true);
  });

  it('keeps counting from 1 in a fight started outright', () => {
    const state: GameState = { ...startedCampaign(), profile: 'master' };
    const fighting = reduce(state, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: ['character_nil'],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
    });
    expect(combatRound(fighting.fight as Fight)).toBe(1);
  });
});
