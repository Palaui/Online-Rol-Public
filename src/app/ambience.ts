import { type BattleMap, type MapStyle, type Tile, terrainAt } from '../core/map/battleMap.ts';
import { decorOf } from '../core/map/decor.ts';
import type { GameState } from '../core/state/gameState.ts';
import { sunlightAt } from '../core/world/sun.ts';
import { AMBIENT_SOUNDS, type Ambience, SILENCE } from '../platform/ambientVoices.ts';

const WATER_REACH = 6;
const FIRE_REACH = 5;
const MURMUR_REACH = 7;
const OUTDOORS: readonly MapStyle[] = [
  'plains',
  'forest',
  'rocks',
  'desert',
  'snow',
  'swamp',
  'town',
];
const UNDERGROUND: readonly MapStyle[] = ['cave', 'mine', 'dungeon'];
const LEAFY: Partial<Readonly<Record<MapStyle, number>>> = {
  forest: 1,
  plains: 0.7,
  swamp: 0.5,
  rocks: 0.3,
  town: 0.35,
};
const BIG_FIRES = /fireplace-lit|firepit|fire-pit|brazier|light-light-fireplace/;
const BUSY_PLACES = ['city', 'village'];

function nearness(from: Tile, spots: readonly Tile[], reach: number): number {
  const closest = Math.min(
    reach,
    ...spots.map((spot) => Math.hypot(spot.x - from.x, spot.y - from.y)),
  );
  return 1 - closest / reach;
}

function waterNear(map: BattleMap, from: Tile): Tile[] {
  const spots: Tile[] = [];
  for (let y = from.y - WATER_REACH; y <= from.y + WATER_REACH; y += 1) {
    for (let x = from.x - WATER_REACH; x <= from.x + WATER_REACH; x += 1) {
      if (terrainAt(map, { x, y }) === 'water') {
        spots.push({ x, y });
      }
    }
  }
  return spots;
}

function firesOf(map: BattleMap): Tile[] {
  return [
    ...(map.props ?? [])
      .filter((prop) => prop.kind === 'campfire' || prop.kind === 'brazier')
      .map((prop) => prop.tile),
    ...decorOf(map)
      .filter((piece) => BIG_FIRES.test(piece.piece) && !piece.piece.includes('unlit'))
      .map((piece) => ({ x: piece.centreX - 0.5, y: piece.centreY - 0.5 })),
  ];
}

function onMap(map: BattleMap, tile: Tile, night: number): Ambience {
  const day = 1 - night;
  const outdoors = OUTDOORS.includes(map.style);
  const innkeepers = map.people
    .filter((person) => person.trade === 'innkeeper')
    .map((person) => person.tile);
  const crowd = map.style === 'town' ? 0.3 * day : 0;
  return {
    birds: outdoors ? (LEAFY[map.style] ?? 0) * day : 0,
    water: nearness(tile, waterNear(map, tile), WATER_REACH),
    fire: nearness(tile, firesOf(map), FIRE_REACH),
    drips: UNDERGROUND.includes(map.style) ? 0.7 : 0,
    murmur: Math.max(crowd, nearness(tile, innkeepers, MURMUR_REACH)),
    frogs: map.style === 'swamp' ? 0.3 + 0.7 * night : 0,
  };
}

export function ambienceFor(state: GameState, character: string): Ambience {
  const night = sunlightAt(state.journey.time).night;
  const fight = state.fight;
  const fighter = fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character,
  );
  const map = fight ? state.maps[fight.map] : undefined;
  if (fighter && map) {
    return onMap(map, fighter.tile, night);
  }
  const place = state.journey.place ? state.places[state.journey.place] : undefined;
  if (!place) {
    return SILENCE;
  }
  const busy = BUSY_PLACES.includes(place.kind);
  return { ...SILENCE, birds: 0.6 * (1 - night), murmur: busy ? 0.2 * (1 - night) : 0 };
}

export function sameAmbience(one: Ambience, other: Ambience): boolean {
  return AMBIENT_SOUNDS.every((sound) => Math.abs(one[sound] - other[sound]) < 0.05);
}
