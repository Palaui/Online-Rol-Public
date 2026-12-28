import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { healthOf, withMealEaten } from '../../../src/core/character/health.ts';
import { characterStats } from '../../../src/core/character/stats.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function sleptWithKitchen(level: number): GameState {
  const started = { ...startedCampaign(), profile: 'master' as const };
  return play(
    started,
    { type: 'setHomeLevel', room: 'kitchen', level },
    {
      type: 'startFight',
      map: VEIN_HOME,
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    },
    { type: 'sleepAtHome', character: SAMPLE_CHARACTER },
  );
}

function being(state: GameState): Character {
  const found = state.characters[SAMPLE_CHARACTER];
  if (!found) {
    throw new Error('no character');
  }
  return found;
}

describe('the kitchen’s supper (S 20, answer 586 A)', () => {
  it('gives as many extra health points as the kitchen’s level', () => {
    const slept = sleptWithKitchen(2);
    const base = characterStats(slept, being(slept)).health.value;
    expect(healthOf(slept, being(slept))).toEqual({ current: base + 2, most: base + 2 });
  });

  it('gives nothing while the kitchen is empty', () => {
    expect(being(sleptWithKitchen(0)).fed).toBeUndefined();
  });

  it('lasts while exploring and through a combat where it is not lost', () => {
    const slept = sleptWithKitchen(3);
    const left = play(slept, { type: 'endFight', pieces: [], rolls: [] });
    expect(being(left).fed).toBe(3);
    const fought = play(
      left,
      { type: 'startFight', map: VEIN_HOME, characters: [SAMPLE_CHARACTER], monsters: [] },
      { type: 'endFight', pieces: [], rolls: [] },
    );
    expect(being(fought).fed).toBe(3);
  });

  it('takes the wounds first, like a shield, and keeps what was not lost', () => {
    const fed: Character = { ...being(sleptWithKitchen(3)), wounds: 5 };
    expect(withMealEaten(fed).wounds).toBe(2);
    expect(withMealEaten(fed).fed).toBeUndefined();
    const scratched = withMealEaten({ ...fed, wounds: 2 });
    expect(scratched.wounds).toBe(0);
    expect(scratched.fed).toBe(1);
    expect(withMealEaten({ ...fed, wounds: 3 }).fed).toBeUndefined();
  });
});
