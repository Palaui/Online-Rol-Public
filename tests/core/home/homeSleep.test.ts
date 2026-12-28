import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { WAKE_HOUR } from '../../../src/core/world/innSleep.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function hurt(state: GameState): GameState {
  const being = state.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  return { ...state, characters: { ...state.characters, [being.id]: { ...being, wounds: 3 } } };
}

const atHome = (state: GameState) =>
  reduce(state, {
    type: 'startFight',
    map: VEIN_HOME,
    characters: [SAMPLE_CHARACTER],
    monsters: [],
    exploring: true,
  });

const sleep = (state: GameState) =>
  reduce(state, { type: 'sleepAtHome', character: SAMPLE_CHARACTER });

describe('sleeping in the Racó (S 20)', () => {
  it('is a free long rest until the morning', () => {
    const home = atHome(hurt(startedCampaign()));
    const slept = sleep(home);
    expect(slept.characters[SAMPLE_CHARACTER]?.wounds).toBe(0);
    expect(slept.characters[SAMPLE_CHARACTER]?.bank).toEqual(
      home.characters[SAMPLE_CHARACTER]?.bank,
    );
    expect(slept.journey.time % MINUTES_PER_DAY).toBe(WAKE_HOUR * MINUTES_PER_HOUR);
    expect(slept.restReport?.kind).toBe('home');
  });

  it('needs the party inside the Racó', () => {
    const away = hurt(startedCampaign());
    expect(sleep(away)).toBe(away);
  });
});
