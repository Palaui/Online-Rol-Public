import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { takenTiles } from '../../../src/core/fight/fight.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { type PersonTrade, personFits, tradeOf } from '../../../src/core/map/people.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { placedIdFor } from '../../../src/core/state/maps.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const withMiner = () =>
  play(arena(), { type: 'placePerson', map: 'field', tile: { x: 3, y: 2 }, name: 'Miner' });

describe('people on battle maps (Mechanics 6.2)', () => {
  it('are placed on free tiles, never twice on one', () => {
    const state = withMiner();
    expect(state.maps.field?.people).toEqual([
      {
        id: 'person_1',
        name: 'Miner',
        tile: { x: 3, y: 2 },
        note: '',
        healPrice: 0,
        unfixes: false,
      },
    ]);
    expect(
      play(state, { type: 'placePerson', map: 'field', tile: { x: 3, y: 2 }, name: 'Other' }),
    ).toBe(state);
  });

  it('keep a note for the master, and can be removed', () => {
    const state = withMiner();
    const person = state.maps.field?.people[0];
    if (!person) {
      throw new Error('missing person');
    }
    const noted = play(state, {
      type: 'savePerson',
      map: 'field',
      person: { ...person, note: 'Sap on dorm la mare.' },
    });
    expect(noted.maps.field?.people[0]?.note).toBe('Sap on dorm la mare.');
    const gone = play(noted, { type: 'removePerson', map: 'field', person: 'person_1' });
    expect(gone.maps.field?.people).toEqual([]);
  });

  it('stand in the way during a fight', () => {
    const state = play(withMiner(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [],
      exploring: true,
    });
    expect(state.fight && takenTiles(state, state.fight).has('3,2')).toBe(true);
  });

  it('travel in the map JSON', () => {
    const map = withMiner().maps.field;
    if (!map) {
      throw new Error('missing map');
    }
    const read = readMapText(mapToText(map));
    expect(typeof read !== 'string' && mapFromText('copy', read).people).toEqual(map.people);
  });

  it('wear their trade, which travels in the map JSON, and refuse an unknown one', () => {
    const state = withMiner();
    const person = state.maps.field?.people[0];
    if (!person) {
      throw new Error('missing person');
    }
    expect(tradeOf(person)).toBe('villager');
    const dressed = play(state, {
      type: 'savePerson',
      map: 'field',
      person: { ...person, trade: 'miner' },
    });
    const map = dressed.maps.field;
    expect(map?.people[0]?.trade).toBe('miner');
    const read = map && readMapText(mapToText(map));
    expect(read && typeof read !== 'string' && mapFromText('copy', read).people[0]?.trade).toBe(
      'miner',
    );
    expect(personFits({ ...person, trade: 'wizard' as PersonTrade })).toBe(false);
  });

  it('in the valley each have a trade', () => {
    const people = Object.values(sampleCampaign().maps).flatMap((map) => map.people);
    expect(people.length).toBeGreaterThan(0);
    expect(people.every((person) => person.trade !== undefined)).toBe(true);
  });

  it('get the id the editor expects before the server answers', () => {
    const state = withMiner();
    const map = state.maps.field;
    if (!map) {
      throw new Error('missing map');
    }
    const expected = placedIdFor(map.people, 'person');
    const placed = play(state, {
      type: 'placePerson',
      map: 'field',
      tile: { x: 5, y: 2 },
      name: 'Pastor',
    });
    expect(placed.maps.field?.people.at(-1)?.id).toBe(expected);
    expect(expected).not.toBe(map.people[0]?.id);
  });

  it('start empty on maps from older saves', () => {
    const state = sampleCampaign();
    const maps = Object.fromEntries(
      Object.entries(state.maps).map(([id, { people: _, ...map }]) => [id, map]),
    );
    const restored = restoreState(JSON.stringify({ version: 40, state: { ...state, maps } }));
    expect(restored?.maps.map_goat_meadow?.people).toEqual([]);
  });
});
