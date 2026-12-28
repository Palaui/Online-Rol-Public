import { describe, expect, it } from 'vitest';
import type { Tile } from '../../../src/core/map/battleMap.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import type { Place, PlaceKind } from '../../../src/core/world/places.ts';
import { VEIN_HOME, veinAnchors, veinHearts } from '../../../src/core/world/vein.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const room = (id: string) =>
  mapFromText(id, { name: id, rows: ['......', '......', '......', '......', '......'] });

const place = (id: string, kind: PlaceKind, maps: string[], x: number): Place => ({
  id,
  name: id,
  kind,
  tile: { x, y: 1 },
  description: '',
  notes: '',
  discovered: kind !== 'anchor',
  maps,
});

function veins(): GameState {
  const base = arena();
  return play(
    {
      ...base,
      maps: { ...base.maps, hall: room('hall'), cave: room('cave'), [VEIN_HOME]: room(VEIN_HOME) },
      places: {
        dungeon: place('dungeon', 'dungeon', ['hall'], 1),
        caves: place('caves', 'dungeon', ['cave'], 5),
        stone: place('stone', 'anchor', [VEIN_HOME], 2),
        rock: place('rock', 'anchor', [VEIN_HOME], 6),
      },
      paths: {
        near: {
          id: 'near',
          from: 'dungeon',
          to: 'stone',
          minutes: 10,
          discovered: false,
          hidden: true,
        },
        far: { id: 'far', from: 'rock', to: 'caves', minutes: 10, discovered: false, hidden: true },
      },
      journey: { ...base.journey, place: 'dungeon' },
    },
    { type: 'placeExit', map: 'hall', tile: { x: 1, y: 0 } },
    { type: 'veinExit', map: 'hall', exit: 'exit_1', vein: true },
    { type: 'placeExit', map: 'cave', tile: { x: 4, y: 4 } },
    { type: 'veinExit', map: 'cave', exit: 'exit_1', vein: true },
    { type: 'placeExit', map: VEIN_HOME, tile: { x: 3, y: 2 } },
    { type: 'veinExit', map: VEIN_HOME, exit: 'exit_1', vein: true },
  );
}

const exploring = (state: GameState, map: string) =>
  play(
    state,
    { type: 'startFight', map, characters: [HERO], monsters: [], exploring: true },
    { type: 'rollInitiative', faces: { fighter_1: 20 }, at: 1, reason: '' },
  );

const nextTo = (state: GameState, tile: Tile) => {
  const at = state.fight?.fighters[0]?.tile ?? { x: -9, y: -9 };
  return Math.max(Math.abs(at.x - tile.x), Math.abs(at.y - tile.y)) <= 1;
};

const touch = (state: GameState, tile: Tile, anchor?: string) =>
  play(state, {
    type: 'takeExit',
    fighter: 'fighter_1',
    tile,
    ...(anchor === undefined ? {} : { anchor }),
  });

const home = (state: GameState) => exploring({ ...state, fight: null }, VEIN_HOME);

describe('the Vein anchors and the Racó (Mechanics 6.8)', () => {
  it('are exits the master marks, kept in the JSON and in saves', () => {
    const state = veins();
    expect(state.maps.hall?.exits).toEqual([
      { id: 'exit_1', tile: { x: 1, y: 0 }, to: null, vein: true },
    ]);
    const written = readMapText(mapToText(state.maps.hall ?? room('hall')));
    expect(typeof written !== 'string' && written.exits).toEqual([
      { tile: { x: 1, y: 0 }, to: null, vein: true },
    ]);
    expect(isGameState(state)).toBe(true);
    const linked = play(state, { type: 'linkExit', map: 'hall', exit: 'exit_1', to: 'cave' });
    expect(linked.maps.hall?.exits[0]).toEqual({ id: 'exit_1', tile: { x: 1, y: 0 }, to: 'cave' });
  });

  it('in a dungeon show the anchor joined to its place on the world map, and stay there', () => {
    const state = exploring(veins(), 'hall');
    expect(veinAnchors(state)).toEqual([]);
    const touched = touch(state, { x: 1, y: 0 });
    expect(touched.fight?.map).toBe('hall');
    expect(veinAnchors(touched).map((each) => each.id)).toEqual(['stone']);
    expect(touched.paths.near?.discovered).toBe(true);
    expect(touched.places.rock?.discovered).toBe(false);
    expect(touched.log.at(-1)?.kind).toBe('anchor_found');
  });

  it('let the party into the Racó from the anchor place, beside its heart and not on it', () => {
    const inside = home(veins());
    expect(inside.fight?.map).toBe(VEIN_HOME);
    expect(nextTo(inside, { x: 3, y: 2 })).toBe(true);
    expect(inside.fight?.fighters[0]?.tile).not.toEqual({ x: 3, y: 2 });
  });

  it('lead out of the Racó, through the heart, to the world map at a found anchor', () => {
    const found = touch(exploring(veins(), 'hall'), { x: 1, y: 0 });
    const inside = home(found);
    expect(touch(inside, { x: 3, y: 2 }, 'rock')).toBe(inside);
    const out = touch(inside, { x: 3, y: 2 });
    expect(out.fight).toBeNull();
    expect(out.journey.place).toBe('stone');
    expect(out.log.at(-1)?.kind).toBe('vein_out');
  });

  it('let the party choose among several anchors', () => {
    const state = veins();
    const both = {
      ...state,
      places: {
        ...state.places,
        stone: { ...(state.places.stone as Place), discovered: true },
        rock: { ...(state.places.rock as Place), discovered: true },
      },
    };
    expect(touch(home(both), { x: 3, y: 2 }, 'rock').journey.place).toBe('rock');
  });

  it('lead nowhere from the Racó before any anchor is found', () => {
    const inside = home(veins());
    expect(touch(inside, { x: 3, y: 2 })).toBe(inside);
  });

  it('keep players out while the master keeps the Vein shut', () => {
    const shut = play(veins(), { type: 'shutVein', shut: true });
    expect(shut.journey.veinShut).toBe(true);
    const asPlayer = { ...shut, playMode: 'videogame' as const, profile: 'player' as const };
    expect(home(asPlayer).fight).toBeNull();
    expect(home(shut).fight?.map).toBe(VEIN_HOME);
    expect(
      play({ ...veins(), profile: 'player' }, { type: 'shutVein', shut: true }).journey.veinShut,
    ).toBeUndefined();
  });
});

describe('the Racó heart drawn as one big crystal (Mechanics 6.8)', () => {
  const vein = (x: number, y: number) => ({
    id: `${x}_${y}`,
    tile: { x, y },
    to: null,
    vein: true as const,
  });

  it('finds every block of four vein squares, once', () => {
    expect(veinHearts([vein(3, 3), vein(4, 3), vein(3, 4), vein(4, 4)])).toEqual([{ x: 3, y: 3 }]);
    expect(veinHearts([vein(3, 3), vein(4, 3), vein(3, 4)])).toEqual([]);
    expect(
      veinHearts([vein(0, 0), vein(1, 0), vein(2, 0), vein(0, 1), vein(1, 1), vein(2, 1)]),
    ).toEqual([{ x: 0, y: 0 }]);
    expect(veinHearts([{ id: 'stairs', tile: { x: 0, y: 0 }, to: 'x' }])).toEqual([]);
  });
});
