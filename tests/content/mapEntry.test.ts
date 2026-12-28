import { describe, expect, it } from 'vitest';
import { distance } from '../../src/core/map/pathing.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { weatherOn } from '../../src/core/world/weather.ts';
import { startedCampaign } from './startingParty.ts';

describe('where the party arrives on a map (chapter 1 playtest)', () => {
  it('starts the hermitage in the nave, away from the way out', () => {
    const state = startedCampaign();
    const hermitage = state.maps.map_hermitage;
    expect(hermitage?.entry).toEqual({ x: 8, y: 16 });
    const exploring = reduce(
      { ...state, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_hermitage',
        characters: Object.keys(state.characters),
        monsters: [],
        exploring: true,
      },
    );
    const party = exploring.fight?.fighters.filter((each) => each.side === 'party') ?? [];
    expect(party.length).toBeGreaterThan(0);
    for (const fighter of party) {
      expect(distance(fighter.tile, { x: 8, y: 16 })).toBeLessThanOrEqual(2);
      for (const exit of hermitage?.exits ?? []) {
        expect(distance(fighter.tile, exit.tile)).toBeGreaterThan(1);
      }
    }
  });
});

describe('rain indoors (chapter 1 playtest)', () => {
  it('never falls inside the hermitage church', () => {
    const state = reduce(
      { ...startedCampaign(), profile: 'master' },
      { type: 'setWeather', weather: 'rain' },
    );
    const church = state.maps.map_hermitage;
    expect(church && weatherOn(state, church)).toBeNull();
  });
});

describe('striking first (four-player playtest)', () => {
  it('wakes every foe of that room: all four goats of the meadow', () => {
    const state = { ...startedCampaign(), profile: 'master' as const };
    const exploring = reduce(state, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: Object.keys(state.characters),
      monsters: [],
      exploring: true,
    });
    const fight = exploring.fight;
    const goat = fight?.fighters.find((each) => each.side === 'foes');
    const hero = fight?.fighters.find((each) => each.side === 'party');
    if (!fight || !goat || !hero) {
      throw new Error('no meadow');
    }
    const beside = {
      ...exploring,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === hero.id ? { ...each, tile: { x: goat.tile.x - 1, y: goat.tile.y } } : each,
        ),
      },
    };
    const struck = reduce(beside, {
      type: 'attack',
      fighter: hero.id,
      choice: { kind: 'weapon', weapon: 0, skill: null },
      target: goat.tile,
      face: 20,
      at: 1,
      reason: '',
    });
    const awake = struck.fight?.fighters.filter((each) => each.side === 'foes' && !each.resting);
    expect(struck.fight?.exploring).toBe(false);
    expect(awake).toHaveLength(4);
  });
});
