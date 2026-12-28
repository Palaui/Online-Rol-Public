import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { innSleepPrice, sleepers, sleepMinutes } from '../../../src/core/world/innSleep.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const coin = (gem: string): Piece => ({ kind: 'gem', gem });
const sleep = {
  type: 'sleepAtInn',
  character: 'character_nil',
  person: 'person_innkeeper',
} as const;

function atTavern(beside: { x: number; y: number }, bank: (Piece | null)[]): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const nil = base.characters.character_nil;
  const lluc = base.characters.character_lluc;
  if (!nil || !lluc) {
    throw new Error('no party');
  }
  const hurt = {
    ...base,
    characters: {
      ...base.characters,
      character_nil: { ...nil, bank: [...bank, ...nil.bank.slice(bank.length)], wounds: 4 },
      character_lluc: { ...lluc, wounds: 7 },
    },
  };
  const started = reduce(hurt, {
    type: 'startFight',
    map: 'map_riudarenes_market',
    characters: ['character_nil'],
    monsters: [],
    exploring: true,
  });
  const fighter = started.fight?.fighters[0];
  if (!fighter) {
    throw new Error('no fighter');
  }
  const moved = reduce(started, {
    type: 'moveFighter',
    fighter: fighter.id,
    to: beside,
    free: true,
  });
  return { ...moved, profile: 'player', selected: 'character_nil' };
}

describe('sleeping at the tavern (answer 451 A)', () => {
  it('costs a coin for each character', () => {
    const state = atTavern({ x: 23, y: 27 }, []);
    expect(innSleepPrice(state)).toBe(sleepers(state));
    expect(sleepers(state)).toBeGreaterThan(1);
  });

  it('wakes at six, a whole night later when it is already past midnight', () => {
    expect(sleepMinutes(22 * MINUTES_PER_HOUR)).toBe(8 * MINUTES_PER_HOUR);
    expect(sleepMinutes(8 * MINUTES_PER_HOUR)).toBe(22 * MINUTES_PER_HOUR);
    expect(sleepMinutes(3 * MINUTES_PER_HOUR)).toBe(27 * MINUTES_PER_HOUR);
  });

  it('heals everyone, takes the coins and wakes the party at six', () => {
    const rich = Array.from({ length: 6 }, () => coin('gem_money_copper'));
    const state = atTavern({ x: 23, y: 27 }, rich);
    const slept = reduce(state, sleep);
    expect(slept).not.toBe(state);
    expect(Object.values(slept.characters).every((each) => each.wounds === 0)).toBe(true);
    expect(slept.journey.time % MINUTES_PER_DAY).toBe(6 * MINUTES_PER_HOUR);
    expect(slept.journey.shortRests).toEqual([]);
    const paid = (slept.characters.character_nil?.bank ?? []).filter((piece) => piece !== null);
    expect(paid.length).toBeLessThan(rich.length);
    expect(slept.log.at(-1)?.kind).toBe('slept');
  });

  it('needs the coins and to be beside Quim', () => {
    const poor = atTavern({ x: 23, y: 27 }, []);
    expect(reduce(poor, sleep)).toBe(poor);
    const far = atTavern({ x: 9, y: 6 }, [coin('gem_money_gold')]);
    expect(reduce(far, sleep)).toBe(far);
  });
});
