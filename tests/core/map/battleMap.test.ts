import { describe, expect, it } from 'vitest';
import {
  type BattleMap,
  terrainAt,
  tileKey,
  withTerrain,
} from '../../../src/core/map/battleMap.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { distance, inSight, reachable } from '../../../src/core/map/pathing.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { testCampaign } from '../state/testCampaign.ts';

function map(rows: string[]): BattleMap {
  return mapFromText('map_test', { name: 'Test', rows });
}

const OPEN = map(['.....', '.....', '.....', '.....', '.....']);

describe('battle map terrain (Mechanics 6.1, 6.2)', () => {
  it('reads the text format an AI can write, and writes it back', () => {
    const text = '{ "name": " Cova ", "rows": ["#####", "#..~#", "#.,.+", "#...#", "#####"] }';
    const read = readMapText(text);
    expect(read).toEqual({
      name: 'Cova',
      rows: ['#####', '#..~#', '#.,.+', '#...#', '#####'],
    });
    if (typeof read === 'string') {
      throw new Error(read);
    }
    const built = mapFromText('map_1', read);
    expect(terrainAt(built, { x: 3, y: 1 })).toBe('water');
    expect(terrainAt(built, { x: 4, y: 2 })).toBe('door');
    expect(terrainAt(built, { x: 2, y: 2 })).toBe('difficult');
    expect(terrainAt(built, { x: 9, y: 9 })).toBeNull();
    expect(built.style).toBe('dungeon');
    expect(JSON.parse(mapToText(built))).toEqual({ ...read, style: 'dungeon' });
  });

  it('writes its vendors and their stock back, and leaves out those on a wall', () => {
    const text = {
      name: 'Mercat',
      style: 'dungeon',
      rows: ['#....', '.....', '.....', '.....', '.....'],
      vendors: [
        {
          name: 'Marxant',
          tile: { x: 1, y: 0 },
          facing: 'down',
          stock: [{ piece: { kind: 'device', copies: 2 }, price: 4, left: 1 }],
        },
        { name: 'Paret', tile: { x: 0, y: 0 }, facing: 'down', stock: [] },
      ],
    };
    const read = readMapText(JSON.stringify(text));
    if (typeof read === 'string') {
      throw new Error(read);
    }
    const built = mapFromText('map_1', read);
    expect(built.vendors.map((vendor) => [vendor.id, vendor.name])).toEqual([
      ['vendor_1', 'Marxant'],
    ]);
    expect(JSON.parse(mapToText(built)).vendors).toEqual([text.vendors[0]]);
  });

  it('keeps the style a map is drawn in, and refuses an unknown one', () => {
    const read = readMapText(
      '{"name":"Prat","style":"plains","rows":[".....",".....",".....",".....","....."]}',
    );
    expect(typeof read !== 'string' && mapFromText('map_1', read).style).toBe('plains');
    expect(
      readMapText('{"name":"x","style":"moon","rows":[".....",".....",".....",".....","....."]}'),
    ).toBe('bad_text');
  });

  it('refuses broken text, uneven rows, odd sizes and unknown terrain', () => {
    expect(readMapText('not json')).toBe('bad_text');
    expect(readMapText('{"name":"x","rows":"....."}')).toBe('bad_text');
    expect(readMapText('{"name":" ","rows":[".....",".....",".....",".....","....."]}')).toBe(
      'name_missing',
    );
    expect(readMapText('{"name":"x","rows":["....","....","....","....","...."]}')).toBe(
      'size_out_of_range',
    );
    expect(readMapText('{"name":"x","rows":[".....","....",".....",".....","....."]}')).toBe(
      'size_out_of_range',
    );
    expect(readMapText('{"name":"x","rows":[".....","..X..",".....",".....","....."]}')).toBe(
      'unknown_terrain',
    );
  });

  it('paints one tile at a time', () => {
    const painted = withTerrain(OPEN, { x: 1, y: 2 }, 'wall');
    expect(terrainAt(painted, { x: 1, y: 2 })).toBe('wall');
    expect(painted.tiles.replace('#', '.')).toBe(OPEN.tiles);
    expect(withTerrain(OPEN, { x: 7, y: 0 }, 'wall')).toBe(OPEN);
  });
});

describe('moving and measuring (Mechanics 6.3, 5.7)', () => {
  it('counts a diagonal step as √2', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 0 })).toBe(3);
    expect(distance({ x: 0, y: 0 }, { x: 1, y: 1 })).toBeCloseTo(Math.SQRT2);
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 1 })).toBeCloseTo(2 + Math.SQRT2);
  });

  it('reaches tiles within the movement, around walls and through difficult ground', () => {
    const costs = reachable(OPEN, { x: 2, y: 2 }, 2);
    expect(costs.get('4,2')).toBe(2);
    expect(costs.get('3,3')).toBe(2);
    expect(costs.has('4,4')).toBe(false);
    const rough = map(['.....', '.,,,.', '.....', '.....', '.....']);
    expect(reachable(rough, { x: 0, y: 1 }, 2).get('1,1')).toBe(2);
    expect(reachable(rough, { x: 0, y: 1 }, 2).has('2,1')).toBe(false);
  });

  it('never walks into walls or water, nor cuts their corners, nor onto taken tiles', () => {
    const walled = map(['.#...', '.#...', '...~.', '.....', '.....']);
    const costs = reachable(walled, { x: 0, y: 0 }, 3);
    expect(costs.has('1,0')).toBe(false);
    expect(costs.has('2,0')).toBe(false);
    expect(costs.has('3,2')).toBe(false);
    expect(reachable(walled, { x: 2, y: 1 }, 2).has('3,2')).toBe(false);
    expect(reachable(OPEN, { x: 0, y: 0 }, 1, new Set([tileKey({ x: 1, y: 0 })])).has('1,0')).toBe(
      false,
    );
  });

  it('lets the sure-footed cross difficult ground at its plain cost (Mechanics 6.3)', () => {
    const rough = map(['.....', '.,,,.', '.....', '.....', '.....']);
    const costs = reachable(rough, { x: 0, y: 1 }, 2, new Set(), 'sureFooted');
    expect(costs.get('2,1')).toBe(2);
    expect(
      reachable(
        map(['.~...', '.....', '.....', '.....', '.....']),
        { x: 0, y: 0 },
        2,
        new Set(),
        'sureFooted',
      ).has('1,0'),
    ).toBe(false);
  });

  it('lets swimmers cross water, but pay difficult ground in full (Mechanics 6.3)', () => {
    const pond = map(['.~~,.', '.....', '.....', '.....', '.....']);
    const costs = reachable(pond, { x: 0, y: 0 }, 4, new Set(), 'swimming');
    expect(costs.get('2,0')).toBe(2);
    expect(costs.get('3,0')).toBe(4);
  });

  it('lets flyers cross water and difficult ground, but never walls (Mechanics 6.3)', () => {
    const pond = map(['.~~~.', '.,#,.', '.....', '.....', '.....']);
    const costs = reachable(pond, { x: 0, y: 0 }, 4, new Set(), 'flying');
    expect(costs.get('4,0')).toBe(4);
    expect(costs.get('1,1')).toBe(2);
    expect(costs.has('2,1')).toBe(false);
  });
});

describe('sight (Mechanics 6.4)', () => {
  it('is blocked by walls between two tiles but not by water', () => {
    const room = map(['.....', '..#..', '.....', '..~..', '.....']);
    expect(inSight(room, { x: 0, y: 1 }, { x: 4, y: 1 })).toBe(false);
    expect(inSight(room, { x: 0, y: 3 }, { x: 4, y: 3 })).toBe(true);
    expect(inSight(room, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(true);
  });
});

describe('maps in the campaign', () => {
  const master = (): GameState => ({ ...testCampaign(), profile: 'master' });

  it('are created, imported, painted, renamed and deleted by the master, and saved', () => {
    let state = reduce(master(), { type: 'createMap', name: 'Pont', width: 6, height: 5 });
    expect(state.viewingMap).toBe('map_1');
    state = reduce(state, {
      type: 'paintTile',
      map: 'map_1',
      tile: { x: 0, y: 0 },
      terrain: 'wall',
    });
    state = reduce(state, {
      type: 'importMap',
      text: { name: 'Cova', rows: ['#####', '#...#', '#...#', '#...#', '#####'] },
    });
    state = reduce(state, { type: 'renameMap', map: 'map_2', name: 'Cova fosca' });
    expect(state.maps.map_1?.tiles[0]).toBe('#');
    expect(state.maps.map_2?.name).toBe('Cova fosca');
    state = reduce(state, { type: 'styleMap', map: 'map_2', style: 'cave' });
    expect(state.maps.map_2?.style).toBe('cave');
    expect(restoreState(serializeState(state))).toEqual(state);
    const deleted = reduce(state, { type: 'deleteMap', map: 'map_2' });
    expect(deleted.maps.map_2).toBeUndefined();
    expect(deleted.viewingMap).toBeNull();
  });

  it('refuses players and bad sizes', () => {
    const player = testCampaign();
    expect(reduce(player, { type: 'createMap', name: 'Pont', width: 6, height: 5 })).toBe(player);
    const state = master();
    expect(reduce(state, { type: 'createMap', name: 'Pont', width: 49, height: 5 })).toBe(state);
  });
});
