import { describe, expect, it } from 'vitest';
import { exploredMap } from '../../../src/core/fight/reach.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { tradeFor } from '../../../src/core/state/shops.ts';
import { rumourOffered } from '../../../src/core/world/night.ts';
import { untoldRumours } from '../../../src/core/world/rumours.ts';
import { MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function inMarket(hour: number, beside: { x: number; y: number }): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const started = reduce(
    { ...base, journey: { ...base.journey, time: hour * MINUTES_PER_HOUR } },
    {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: ['character_nil'],
      monsters: [],
      exploring: true,
    },
  );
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

const BESIDE_QUIM = { x: 23, y: 27 };
const BESIDE_MARXANT = { x: 9, y: 6 };
const rumour = {
  type: 'nightRumour',
  character: 'character_nil',
  person: 'person_innkeeper',
} as const;

describe('the night (answers 412 to 414, 422)', () => {
  it('closes the Marxant and the smith until the morning', () => {
    const buy = {
      type: 'buyFromVendor',
      character: 'character_nil',
      vendor: 'vendor_2',
      item: 0,
    } as const;
    expect(tradeFor(inMarket(22, BESIDE_MARXANT), buy)).toEqual({ problem: 'closed' });
    expect(tradeFor(inMarket(10, BESIDE_MARXANT), buy)).not.toEqual({ problem: 'closed' });
  });

  it('brings Martina, the stranger, to the tavern only at night', () => {
    const at = (state: GameState) => exploredMap(state)?.people.map((person) => person.id) ?? [];
    expect(at(inMarket(10, BESIDE_QUIM))).not.toContain('person_stranger');
    expect(at(inMarket(23, BESIDE_QUIM))).toContain('person_stranger');
  });

  it('lets Quim tell one rumour a night, for free', () => {
    const day = inMarket(10, BESIDE_QUIM);
    expect(rumourOffered(day, 'character_nil', 'person_innkeeper')).toBe(false);
    const night = inMarket(22, BESIDE_QUIM);
    const untold = untoldRumours(night).length;
    expect(untold).toBeGreaterThan(0);
    const told = reduce(night, { ...rumour, pick: 0 });
    expect(untoldRumours(told)).toHaveLength(untold - 1);
    expect(told.characters).toEqual(night.characters);
    expect(told.log.at(-1)).toMatchObject({
      kind: 'night_rumour',
      params: { who: 'Quim, el taverner' },
    });
    expect(reduce(told, { ...rumour, pick: 0 })).toBe(told);
    const nextNight = {
      ...told,
      journey: { ...told.journey, time: told.journey.time + 24 * MINUTES_PER_HOUR },
    };
    expect(rumourOffered(nextNight, 'character_nil', 'person_innkeeper')).toBe(true);
  });

  it('counts the small hours as the same night', () => {
    const late = inMarket(22, BESIDE_QUIM);
    const told = reduce(late, { ...rumour, pick: 0 });
    const small = { ...told, journey: { ...told.journey, time: 27 * MINUTES_PER_HOUR } };
    expect(rumourOffered(small, 'character_nil', 'person_innkeeper')).toBe(false);
  });
});
