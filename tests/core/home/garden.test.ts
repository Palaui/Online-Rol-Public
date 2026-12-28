import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { FLOWER_DAYS, gardenBeds, VEGETABLE_BED } from '../../../src/core/home/garden.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { MINUTES_PER_DAY } from '../../../src/core/world/travelTime.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const pick = (bed: number): Action => ({ type: 'pickFlower', character: SAMPLE_CHARACTER, bed });
const bankOf = (state: GameState) => state.characters[SAMPLE_CHARACTER]?.bank ?? [];

function inGarden(level: number): GameState {
  const started = withoutStations(startedCampaign());
  const being = started.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  return play(
    {
      ...started,
      home: { levels: { garden: level }, earned: [] },
      characters: { ...started.characters, [being.id]: { ...being, bank: [null, null, null] } },
    },
    {
      type: 'startFight',
      map: VEIN_HOME,
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    },
  );
}

const later = (state: GameState, days: number): GameState => ({
  ...state,
  journey: { ...state.journey, time: state.journey.time + days * MINUTES_PER_DAY },
});

describe('the Racó’s garden (answers 552, 566 A)', () => {
  it('has a bed for each colour its level reaches: white, then green, then blue', () => {
    expect(gardenBeds(inGarden(0))).toEqual([]);
    expect(gardenBeds(inGarden(1))).toEqual([0]);
    expect(gardenBeds(inGarden(3))).toEqual([0, 1, 2]);
  });

  it('gives a flower that crumbles into dust of its bed’s colour', () => {
    const picked = play(inGarden(2), pick(1));
    expect(bankOf(picked)).toContainEqual({ kind: 'gem', gem: 'gem_dust_green' });
  });

  it('grows the next flower three days later, and never piles them up', () => {
    const picked = play(inGarden(1), pick(0));
    expect(play(picked, pick(0))).toBe(picked);
    expect(play(later(picked, FLOWER_DAYS - 1), pick(0))).toEqual(later(picked, FLOWER_DAYS - 1));
    const again = play(later(picked, FLOWER_DAYS * 4), pick(0), pick(0));
    expect(bankOf(again).filter(Boolean)).toHaveLength(2);
  });

  it('has no bed above its level, and works only in the Racó', () => {
    expect(play(inGarden(1), pick(1))).toEqual(inGarden(1));
    const away = { ...inGarden(1), fight: null };
    expect(play(away, pick(0))).toBe(away);
  });
});

describe('the Racó’s vegetable patch (answer 670 A)', () => {
  it('gives a travel ration every day once there is a garden', () => {
    const none = inGarden(0);
    expect(play(none, pick(VEGETABLE_BED))).toBe(none);
    const garden = inGarden(1);
    const picked = play(garden, pick(VEGETABLE_BED));
    expect(picked.foodBag[0]).toEqual({ kind: 'gem', gem: 'gem_food_ration' });
    expect(play(picked, pick(VEGETABLE_BED))).toBe(picked);
    const tomorrow = play(later(picked, 1), pick(VEGETABLE_BED));
    expect(tomorrow.foodBag.filter((piece) => piece !== null)).toHaveLength(2);
  });
});
