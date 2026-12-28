import { strideOf } from '../character/stats.ts';
import { nextId } from '../gems/editing.ts';
import {
  type BattleMap,
  type BookLesson,
  canStand,
  canWalk,
  type DisarmWay,
  emptyMap,
  footprint,
  isMapBelow,
  LONGEST_MAP_NAME,
  MAP_STYLES,
  type MapBelow,
  type MapStyle,
  type SecretKind,
  sizeFits,
  TERRAINS,
  type Terrain,
  type Tile,
  type TrapKind,
  terrainAt,
  tileKey,
  withFoe,
  withProp,
  withTerrain,
} from '../map/battleMap.ts';
import {
  type DecorPiece,
  decorOf,
  isDecorPiece,
  MOST_DECOR,
  raisedDecor,
  withDecor,
  withoutDecor,
} from '../map/decor.ts';
import { type FloorMaterial, isFloorMaterial, withFloor } from '../map/floors.ts';
import { withoutExplored } from '../map/fog.ts';
import { isExitDifficulty, type MapText, mapFromText, mapTextProblem } from '../map/mapText.ts';
import { type Person, personFits } from '../map/people.ts';
import { isPropKind, type PropKind, propNeedsWall } from '../map/props.ts';
import { type RoadEncounter, roadFits } from '../map/roadEncounter.ts';
import {
  EVERYONE,
  HIGHEST_LESSON_RARITY,
  HIGHEST_SECRET_DIFFICULTY,
  isSprung,
  secretAt,
  secretById,
  withContents,
  withFound,
  withLesson,
  withLink,
  withMarkText,
  withSecret,
} from '../map/secrets.ts';
import { type Vendor, vendorFits } from '../shops/shops.ts';
import type { NewPiece } from './actions.ts';
import { withChestOpened } from './chests.ts';
import type { GameState } from './gameState.ts';
import { newPieceFor } from './pieces.ts';

export type MapAction =
  | {
      readonly type: 'createMap';
      readonly name: string;
      readonly width: number;
      readonly height: number;
    }
  | { readonly type: 'importMap'; readonly text: MapText }
  | {
      readonly type: 'paintTile';
      readonly map: string;
      readonly tile: Tile;
      readonly terrain: Terrain;
    }
  | {
      readonly type: 'placeFoe';
      readonly map: string;
      readonly tile: Tile;
      readonly template: string | null;
      readonly hidden?: number;
    }
  | {
      readonly type: 'placeSecret';
      readonly map: string;
      readonly tile: Tile;
      readonly kind: SecretKind | null;
      readonly difficulty: number;
      readonly damage: number;
      readonly size: number;
      readonly trap?: TrapKind;
      readonly disarm?: DisarmWay;
      readonly hold?: boolean;
    }
  | {
      readonly type: 'linkSecret';
      readonly map: string;
      readonly lever: string;
      readonly target: string;
    }
  | { readonly type: 'revealSecret'; readonly map: string; readonly secret: string }
  | {
      readonly type: 'writeMark';
      readonly map: string;
      readonly mark: string;
      readonly text: string;
    }
  | {
      readonly type: 'teachBook';
      readonly map: string;
      readonly book: string;
      readonly lesson: BookLesson | null;
    }
  | { readonly type: 'renameMap'; readonly map: string; readonly name: string }
  | { readonly type: 'styleMap'; readonly map: string; readonly style: MapStyle }
  | { readonly type: 'roamMap'; readonly map: string; readonly roam: boolean }
  | { readonly type: 'shelterMap'; readonly map: string; readonly sheltered: boolean }
  | { readonly type: 'roadMap'; readonly map: string; readonly road: RoadEncounter | null }
  | { readonly type: 'setBelow'; readonly map: string; readonly below: MapBelow | null }
  | { readonly type: 'forgetMap'; readonly map: string }
  | {
      readonly type: 'placeVendor';
      readonly map: string;
      readonly tile: Tile;
      readonly name: string;
    }
  | { readonly type: 'saveVendor'; readonly map: string; readonly vendor: Vendor }
  | { readonly type: 'removeVendor'; readonly map: string; readonly vendor: string }
  | {
      readonly type: 'placePerson';
      readonly map: string;
      readonly tile: Tile;
      readonly name: string;
    }
  | { readonly type: 'savePerson'; readonly map: string; readonly person: Person }
  | { readonly type: 'removePerson'; readonly map: string; readonly person: string }
  | {
      readonly type: 'saveChest';
      readonly map: string;
      readonly chest: string;
      readonly contents: readonly NewPiece[];
    }
  | { readonly type: 'openChest'; readonly map: string; readonly chest: string }
  | { readonly type: 'placeExit'; readonly map: string; readonly tile: Tile }
  | {
      readonly type: 'placeProp';
      readonly map: string;
      readonly tile: Tile;
      readonly kind: PropKind | null;
    }
  | {
      readonly type: 'linkExit';
      readonly map: string;
      readonly exit: string;
      readonly to: string | null;
    }
  | { readonly type: 'removeExit'; readonly map: string; readonly exit: string }
  | {
      readonly type: 'veinExit';
      readonly map: string;
      readonly exit: string;
      readonly vein: boolean;
    }
  | {
      readonly type: 'hideExit';
      readonly map: string;
      readonly exit: string;
      readonly difficulty: number;
    }
  | { readonly type: 'saveDecor'; readonly map: string; readonly decor: DecorPiece }
  | {
      readonly type: 'addDecor';
      readonly map: string;
      readonly decor: readonly DecorPiece[];
    }
  | {
      readonly type: 'paintFloor';
      readonly map: string;
      readonly tile: Tile;
      readonly material: FloorMaterial;
    }
  | { readonly type: 'removeDecor'; readonly map: string; readonly decor: string }
  | {
      readonly type: 'stackDecor';
      readonly map: string;
      readonly decor: string;
      readonly up: boolean;
    }
  | { readonly type: 'deleteMap'; readonly map: string }
  | { readonly type: 'viewMap'; readonly map: string | null };

export function placedIdFor(
  placed: readonly { readonly id: string }[],
  prefix: 'vendor' | 'person' | 'exit',
): string {
  return nextId(Object.fromEntries(placed.map((each) => [each.id, each])), prefix);
}

function nameFits(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= LONGEST_MAP_NAME;
}

function foeFits(state: GameState, map: BattleMap, tile: Tile, template: string): boolean {
  const monster = state.monsters[template];
  if (!monster || !canStand(map, tile, monster.size, strideOf(state, monster))) {
    return false;
  }
  const cover = new Set(footprint(tile, monster.size).map(tileKey));
  const others = map.foes
    .filter((foe) => tileKey(foe.tile) !== tileKey(tile))
    .flatMap((foe) => footprint(foe.tile, state.monsters[foe.template]?.size ?? 1));
  return [
    ...others,
    ...map.vendors.map((each) => each.tile),
    ...map.people.map((each) => each.tile),
  ].every((each) => !cover.has(tileKey(each)));
}

function standsThere(map: BattleMap, tile: Tile): boolean {
  return [...map.vendors, ...map.people, ...map.foes].some(
    (each) => tileKey(each.tile) === tileKey(tile),
  );
}

function withMap(state: GameState, map: BattleMap): GameState {
  return { ...state, maps: { ...state.maps, [map.id]: map } };
}

function added(state: GameState, map: BattleMap): GameState {
  return { ...withMap(state, map), viewingMap: map.id };
}

function removed(state: GameState, id: string): GameState {
  if (!(id in state.maps)) {
    return state;
  }
  const { [id]: _, ...maps } = state.maps;
  const places = Object.fromEntries(
    Object.entries(state.places).map(([key, place]) => [
      key,
      place.maps.includes(id)
        ? { ...place, maps: place.maps.filter((each) => each !== id) }
        : place,
    ]),
  );
  const { [id]: _met, ...roadMet } = state.progress.roadMet ?? {};
  const waylaid = state.journey.waylaid;
  return {
    ...state,
    maps,
    places,
    voices: Object.fromEntries(
      Object.entries(state.voices).filter(([key]) => !key.startsWith(`${id}/`)),
    ),
    progress: state.progress.roadMet ? { ...state.progress, roadMet } : state.progress,
    journey:
      waylaid?.offered === id
        ? { ...state.journey, waylaid: { ...waylaid, offered: null } }
        : state.journey,
    viewingMap: state.viewingMap === id ? null : state.viewingMap,
  };
}

export function reduceMaps(state: GameState, action: MapAction): GameState {
  switch (action.type) {
    case 'createMap':
      return nameFits(action.name) && sizeFits(action.width, action.height)
        ? added(
            state,
            emptyMap(nextId(state.maps, 'map'), action.name.trim(), action.width, action.height),
          )
        : state;
    case 'importMap': {
      const text = { ...action.text, name: action.text.name.trim() };
      return mapTextProblem(text) === null
        ? added(state, mapFromText(nextId(state.maps, 'map'), text))
        : state;
    }
    case 'paintTile': {
      const map = state.maps[action.map];
      return map && TERRAINS.includes(action.terrain)
        ? withMap(state, withTerrain(map, action.tile, action.terrain))
        : state;
    }
    case 'saveDecor': {
      const map = state.maps[action.map];
      const known = map && decorOf(map).some((each) => each.id === action.decor.id);
      return map && isDecorPiece(action.decor, map) && (known || decorOf(map).length < MOST_DECOR)
        ? withMap(state, withDecor(map, action.decor))
        : state;
    }
    case 'addDecor': {
      const map = state.maps[action.map];
      if (
        !map ||
        action.decor.length === 0 ||
        decorOf(map).length + action.decor.length > MOST_DECOR ||
        !action.decor.every((piece) => isDecorPiece(piece, map))
      ) {
        return state;
      }
      return withMap(
        state,
        action.decor.reduce((placed, piece) => withDecor(placed, piece), map),
      );
    }
    case 'paintFloor': {
      const map = state.maps[action.map];
      return map && isFloorMaterial(action.material)
        ? withMap(state, withFloor(map, action.tile, action.material))
        : state;
    }
    case 'removeDecor': {
      const map = state.maps[action.map];
      return map ? withMap(state, withoutDecor(map, action.decor)) : state;
    }
    case 'stackDecor': {
      const map = state.maps[action.map];
      return map ? withMap(state, raisedDecor(map, action.decor, action.up)) : state;
    }
    case 'placeProp': {
      const map = state.maps[action.map];
      if (!map || (action.kind !== null && !isPropKind(action.kind))) {
        return state;
      }
      if (action.kind !== null && propNeedsWall(action.kind) && standsThere(map, action.tile)) {
        return state;
      }
      return withMap(state, withProp(map, action.tile, action.kind));
    }
    case 'placeFoe': {
      const map = state.maps[action.map];
      const known = action.template === null || action.template in state.monsters;
      const hidden = action.hidden ?? 0;
      const hiddenFits =
        Number.isInteger(hidden) && hidden >= 0 && hidden <= HIGHEST_SECRET_DIFFICULTY;
      const fits =
        map !== undefined &&
        (action.template === null || foeFits(state, map, action.tile, action.template));
      return map && known && hiddenFits && fits && state.fight?.map !== action.map
        ? withMap(state, withFoe(map, action.tile, action.template, hidden))
        : state;
    }
    case 'placeSecret': {
      const map = state.maps[action.map];
      return map && state.fight?.map !== action.map
        ? withMap(
            state,
            withSecret(map, action.tile, action.kind, {
              difficulty: action.difficulty,
              damage: action.damage,
              size: action.size,
              ...(action.trap ? { trap: action.trap } : {}),
              ...(action.disarm ? { disarm: action.disarm } : {}),
              ...(action.hold ? { hold: true } : {}),
            }),
          )
        : state;
    }
    case 'linkSecret': {
      const map = state.maps[action.map];
      return map && state.fight?.map !== action.map
        ? withMap(state, withLink(map, action.lever, action.target))
        : state;
    }
    case 'writeMark': {
      const map = state.maps[action.map];
      return map ? withMap(state, withMarkText(map, action.mark, action.text)) : state;
    }
    case 'teachBook': {
      const map = state.maps[action.map];
      const fits =
        action.lesson === null ||
        (action.lesson.family in state.monsterFamilies &&
          Number.isInteger(action.lesson.upTo) &&
          action.lesson.upTo >= 0 &&
          action.lesson.upTo <= HIGHEST_LESSON_RARITY);
      return map && fits ? withMap(state, withLesson(map, action.book, action.lesson)) : state;
    }
    case 'revealSecret': {
      const map = state.maps[action.map];
      return map ? withMap(state, withFound(map, action.secret, EVERYONE)) : state;
    }
    case 'renameMap': {
      const map = state.maps[action.map];
      return map && nameFits(action.name)
        ? withMap(state, { ...map, name: action.name.trim() })
        : state;
    }
    case 'forgetMap': {
      const map = state.maps[action.map];
      return map?.explored ? withMap(state, withoutExplored(map)) : state;
    }
    case 'setBelow': {
      const map = state.maps[action.map];
      if (!map) {
        return state;
      }
      const { below: _, ...rest } = map;
      if (action.below === null) {
        return map.below ? withMap(state, rest) : state;
      }
      const fits =
        isMapBelow(action.below) && action.below.map !== map.id && action.below.map in state.maps;
      return fits
        ? withMap(state, {
            ...rest,
            below: { map: action.below.map, x: action.below.x, y: action.below.y },
          })
        : state;
    }
    case 'roamMap': {
      const map = state.maps[action.map];
      if (!map || typeof action.roam !== 'boolean' || (map.roam === true) === action.roam) {
        return state;
      }
      const { roam: _, ...rest } = map;
      return withMap(state, action.roam ? { ...rest, roam: true } : rest);
    }
    case 'shelterMap': {
      const map = state.maps[action.map];
      if (!map || (map.sheltered === true) === action.sheltered) {
        return state;
      }
      const { sheltered: _, ...rest } = map;
      return withMap(state, action.sheltered ? { ...rest, sheltered: true } : rest);
    }
    case 'roadMap': {
      const map = state.maps[action.map];
      if (!map || (action.road !== null && !roadFits(action.road))) {
        return state;
      }
      const { road: _, ...rest } = map;
      return withMap(state, action.road ? { ...rest, road: action.road } : rest);
    }
    case 'styleMap': {
      const map = state.maps[action.map];
      return map && MAP_STYLES.includes(action.style)
        ? withMap(state, { ...map, style: action.style })
        : state;
    }
    case 'placeVendor': {
      const map = state.maps[action.map];
      if (!map || !canWalk(terrainAt(map, action.tile)) || standsThere(map, action.tile)) {
        return state;
      }
      if (secretAt(map, action.tile) || state.fight?.map === action.map) {
        return state;
      }
      const vendor: Vendor = {
        id: placedIdFor(map.vendors, 'vendor'),
        name: action.name,
        tile: action.tile,
        facing: 'down',
        stock: [],
      };
      return vendorFits(state, vendor)
        ? withMap(state, { ...map, vendors: [...map.vendors, vendor] })
        : state;
    }
    case 'saveVendor': {
      const map = state.maps[action.map];
      const before = map?.vendors.find((each) => each.id === action.vendor.id);
      if (!map || !before || !vendorFits(state, action.vendor)) {
        return state;
      }
      const vendor = { ...action.vendor, name: action.vendor.name.trim(), tile: before.tile };
      return withMap(state, {
        ...map,
        vendors: map.vendors.map((each) => (each.id === vendor.id ? vendor : each)),
      });
    }
    case 'removeVendor': {
      const map = state.maps[action.map];
      return map && state.fight?.map !== action.map
        ? withMap(state, {
            ...map,
            vendors: map.vendors.filter((each) => each.id !== action.vendor),
          })
        : state;
    }
    case 'placePerson': {
      const map = state.maps[action.map];
      if (!map || !canWalk(terrainAt(map, action.tile)) || standsThere(map, action.tile)) {
        return state;
      }
      if (secretAt(map, action.tile) || state.fight?.map === action.map) {
        return state;
      }
      const person: Person = {
        id: placedIdFor(map.people, 'person'),
        name: action.name,
        tile: action.tile,
        note: '',
        healPrice: 0,
        unfixes: false,
      };
      return personFits(person)
        ? withMap(state, { ...map, people: [...map.people, person] })
        : state;
    }
    case 'savePerson': {
      const map = state.maps[action.map];
      const before = map?.people.find((each) => each.id === action.person.id);
      if (!map || !before || !personFits(action.person)) {
        return state;
      }
      const person = { ...action.person, name: action.person.name.trim(), tile: before.tile };
      return withMap(state, {
        ...map,
        people: map.people.map((each) => (each.id === person.id ? person : each)),
      });
    }
    case 'removePerson': {
      const map = state.maps[action.map];
      if (!map || state.fight?.map === action.map) {
        return state;
      }
      const { [`${action.map}/${action.person}`]: _, ...voices } = state.voices;
      return withMap(
        { ...state, voices },
        { ...map, people: map.people.filter((each) => each.id !== action.person) },
      );
    }
    case 'saveChest': {
      const map = state.maps[action.map];
      const known = action.contents.every((piece) => newPieceFor(state, piece) !== null);
      return map && known
        ? withMap(state, withContents(map, action.chest, action.contents))
        : state;
    }
    case 'openChest': {
      const map = state.maps[action.map];
      const chest = map && secretById(map, action.chest);
      return map && chest?.kind === 'chest' && !isSprung(map, chest.id)
        ? withChestOpened(state, map, chest)
        : state;
    }
    case 'placeExit': {
      const map = state.maps[action.map];
      const here = map?.exits.some((each) => tileKey(each.tile) === tileKey(action.tile));
      if (!map || here || !canWalk(terrainAt(map, action.tile))) {
        return state;
      }
      const id = placedIdFor(map.exits, 'exit');
      return withMap(state, { ...map, exits: [...map.exits, { id, tile: action.tile, to: null }] });
    }
    case 'linkExit': {
      const map = state.maps[action.map];
      const fits = action.to === null || (action.to in state.maps && action.to !== action.map);
      return map && fits
        ? withMap(state, {
            ...map,
            exits: map.exits.map((each) => {
              if (each.id !== action.exit) {
                return each;
              }
              const { vein: _, ...plain } = each;
              return action.to === null ? { ...each, to: null } : { ...plain, to: action.to };
            }),
          })
        : state;
    }
    case 'hideExit': {
      const map = state.maps[action.map];
      const fits = action.difficulty === 0 || isExitDifficulty(action.difficulty);
      return map && fits && map.exits.some((each) => each.id === action.exit)
        ? withMap(state, {
            ...map,
            exits: map.exits.map((each) => {
              if (each.id !== action.exit) {
                return each;
              }
              const { hidden: _, ...shown } = each;
              return action.difficulty > 0 ? { ...shown, hidden: action.difficulty } : shown;
            }),
          })
        : state;
    }
    case 'veinExit': {
      const map = state.maps[action.map];
      return map?.exits.some((each) => each.id === action.exit)
        ? withMap(state, {
            ...map,
            exits: map.exits.map((each) => {
              if (each.id !== action.exit) {
                return each;
              }
              const { vein: _, ...plain } = each;
              return action.vein ? { ...plain, to: null, vein: true as const } : plain;
            }),
          })
        : state;
    }
    case 'removeExit': {
      const map = state.maps[action.map];
      return map
        ? withMap(state, { ...map, exits: map.exits.filter((each) => each.id !== action.exit) })
        : state;
    }
    case 'deleteMap':
      return state.fight?.map === action.map ? state : removed(state, action.map);
    case 'viewMap':
      return action.map === null || action.map in state.maps
        ? { ...state, viewingMap: action.map }
        : state;
  }
}
