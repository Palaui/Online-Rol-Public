import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { minutesUntil } from '../../../src/core/world/tavernWait.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function atTavern(beside: { x: number; y: number }): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const started = reduce(base, {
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

const wait = { type: 'waitUntil', character: 'character_nil', person: 'person_innkeeper' } as const;

describe('waiting at the tavern (answer 415)', () => {
  it('counts the minutes to the next 6, 12, 18 or 0 hours, a whole day when it is that hour', () => {
    expect(minutesUntil(8 * MINUTES_PER_HOUR, 12)).toBe(4 * MINUTES_PER_HOUR);
    expect(minutesUntil(20 * MINUTES_PER_HOUR, 6)).toBe(10 * MINUTES_PER_HOUR);
    expect(minutesUntil(MINUTES_PER_DAY + 18 * MINUTES_PER_HOUR, 18)).toBe(MINUTES_PER_DAY);
  });

  it('passes the time talking with Quim, the innkeeper, for free', () => {
    const state = atTavern({ x: 23, y: 27 });
    const day = Math.floor(state.journey.time / MINUTES_PER_DAY);
    const night = reduce(state, { ...wait, hour: 0 });
    expect(night.journey.time).toBe((day + 1) * MINUTES_PER_DAY);
    expect(night.characters).toEqual(state.characters);
    expect(night.log.at(-1)?.kind).toBe('waited');
  });

  it('needs to be beside him', () => {
    const state = atTavern({ x: 9, y: 6 });
    expect(reduce(state, { ...wait, hour: 6 })).toBe(state);
  });
});

describe('waiting at the tavern, edge cases (review)', () => {
  it('refuses hours that are not 6, 12, 18 or 0, so the clock never goes back', () => {
    const state = atTavern({ x: 23, y: 27 });
    expect(reduce(state, { ...wait, hour: -100 as 0 })).toBe(state);
    expect(reduce(state, { ...wait, hour: 7 as 6 })).toBe(state);
  });

  it('needs the innkeeper to be there at that hour', () => {
    const state = atTavern({ x: 23, y: 27 });
    const market = state.maps.map_riudarenes_market;
    if (!market) {
      throw new Error('no market');
    }
    const nightOnly = {
      ...state,
      maps: {
        ...state.maps,
        map_riudarenes_market: {
          ...market,
          people: market.people.map((person) =>
            person.id === 'person_innkeeper' ? { ...person, hours: 'night' as const } : person,
          ),
        },
      },
    };
    expect(reduce(nightOnly, { ...wait, hour: 12 })).toBe(nightOnly);
  });
});
