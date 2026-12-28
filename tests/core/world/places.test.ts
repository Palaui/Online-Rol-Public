import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { isStop, pathSeen, placeAt } from '../../../src/core/world/places.ts';
import { withWorldTerrain } from '../../../src/core/world/worldMap.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { testCampaign } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function island(): GameState {
  const base = { ...testCampaign(), profile: 'master' as const };
  const land = Array.from({ length: 10 }, (_, x) =>
    Array.from({ length: 10 }, (__, y) => ({ x, y })),
  ).flat();
  return { ...base, world: withWorldTerrain(base.world, land, 'plains') };
}

const town = (name: string, discovered = false) =>
  ({ name, kind: 'village', description: '', notes: '', discovered }) as const;

describe('places and paths (Mechanics 6.5)', () => {
  it('are made on land by the master, one place per cell', () => {
    const state = play(
      island(),
      { type: 'addPlace', tile: { x: 1, y: 1 }, place: town(' Vila ') },
      { type: 'addPlace', tile: { x: 1, y: 1 }, place: town('Altra') },
      { type: 'addPlace', tile: { x: 12, y: 12 }, place: town('Al mar') },
    );
    expect(Object.values(state.places).map((place) => place.name)).toEqual(['Vila']);
    expect(placeAt(state, { x: 1, y: 1 })?.name).toBe('Vila');
    const player = { ...island(), profile: 'player' as const };
    expect(reduce(player, { type: 'addPlace', tile: { x: 2, y: 2 }, place: town('Vila') })).toBe(
      player,
    );
  });

  it('join once, and lose their paths when a place goes', () => {
    let state = play(
      island(),
      { type: 'addPlace', tile: { x: 1, y: 1 }, place: town('A', true) },
      { type: 'addPlace', tile: { x: 8, y: 8 }, place: town('B', true) },
      { type: 'addPath', from: 'place_1', to: 'place_2', minutes: 180 },
      { type: 'addPath', from: 'place_2', to: 'place_1', minutes: 300 },
    );
    expect(Object.values(state.paths)).toEqual([
      { id: 'path_1', from: 'place_1', to: 'place_2', minutes: 180, discovered: true },
    ]);
    state = reduce(state, { type: 'savePath', id: 'path_1', minutes: 240, discovered: false });
    expect(state.paths.path_1 && pathSeen(state, state.paths.path_1)).toBe(false);
    state = reduce(state, { type: 'deletePlace', id: 'place_2' });
    expect(state.paths).toEqual({});
  });

  it('show a path only once both ends are discovered, and reveal by zone', () => {
    let state = play(
      island(),
      { type: 'addPlace', tile: { x: 1, y: 1 }, place: town('A', true) },
      { type: 'addPlace', tile: { x: 8, y: 8 }, place: town('B') },
      { type: 'addPlace', tile: { x: 9, y: 1 }, place: town('C') },
      { type: 'addPath', from: 'place_1', to: 'place_2', minutes: 180 },
    );
    expect(state.paths.path_1 && pathSeen(state, state.paths.path_1)).toBe(false);
    state = reduce(state, { type: 'revealZone', centre: { x: 8, y: 7 }, radius: 2 });
    expect(state.places.place_2?.discovered).toBe(true);
    expect(state.places.place_3?.discovered).toBe(false);
    expect(state.paths.path_1 && pathSeen(state, state.paths.path_1)).toBe(true);
  });

  it('start empty in saves from before them', () => {
    const { places: _, paths: __, ...old } = testCampaign();
    const restored = restoreState(JSON.stringify({ version: 18, state: old }));
    expect(restored?.places).toEqual({});
    expect(restored?.paths).toEqual({});
  });
});

describe('saving a place from an editor opened earlier (review)', () => {
  it('keeps the maps and tile it has now, whatever the editor carried', () => {
    const state = { ...startedCampaign(), profile: 'master' as const };
    const place = state.places.place_riudarenes;
    if (!place) {
      throw new Error('no village');
    }
    const stale = { ...place, maps: [], tile: { x: 0, y: 0 }, name: 'Estanyol Nou' };
    const saved = reduce(state, { type: 'savePlace', id: place.id, place: stale });
    expect(saved.places.place_riudarenes?.name).toBe('Estanyol Nou');
    expect(saved.places.place_riudarenes?.maps).toEqual(place.maps);
    expect(saved.places.place_riudarenes?.tile).toEqual(place.tile);
  });
});

describe('places that are only a stop (GDD Art and Audio, the pins)', () => {
  it('are the places with no map, like the wayside well, and never the village', () => {
    const { places } = sampleCampaign();
    expect(places.place_wayside_well && isStop(places.place_wayside_well)).toBe(true);
    expect(places.place_riudarenes && isStop(places.place_riudarenes)).toBe(false);
  });
});
