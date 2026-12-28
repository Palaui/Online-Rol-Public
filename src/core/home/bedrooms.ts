import { exploringBeside, SERVICE_REACH } from '../fight/reach.ts';
import { type BattleMap, type Tile, terrainAt } from '../map/battleMap.ts';
import type { DecorPiece } from '../map/decor.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { inVeinHome, VEIN_HOME_MAPS } from '../world/vein.ts';
import { BEDROOMS, type BedroomRole, isBedroom } from './bedroomRoles.ts';
import { isRoomStyle } from './roomStyles.ts';

export type BedroomAction =
  | { readonly type: 'setBedroom'; readonly character: string; readonly bedroom: number }
  | { readonly type: 'setRoomStyle'; readonly character: string; readonly style: string };

interface BedroomPlace {
  readonly map: string;
  readonly bedroom: number;
  readonly tiles: readonly Tile[];
  readonly door: Tile | null;
  readonly wardrobe: Tile | null;
}

const STEPS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function assigned(state: GameState): Readonly<Record<string, number>> {
  const ids = Object.keys(state.characters);
  const chosen = state.home.bedrooms ?? {};
  const taken = new Set(Object.values(chosen));
  const free = Array.from({ length: BEDROOMS }, (_, at) => at + 1).filter(
    (bedroom) => !taken.has(bedroom),
  );
  const rest = ids.filter((id) => chosen[id] === undefined);
  return Object.fromEntries([
    ...ids.flatMap((id) => (chosen[id] === undefined ? [] : [[id, chosen[id]] as const])),
    ...rest.flatMap((id, at) => (free[at] === undefined ? [] : [[id, free[at]] as const])),
  ]);
}

export function bedroomOf(state: GameState, character: string): number | null {
  return assigned(state)[character] ?? null;
}

export function ownerOf(state: GameState, bedroom: number): string | null {
  return Object.entries(assigned(state)).find(([, each]) => each === bedroom)?.[0] ?? null;
}

const tileOf = (piece: DecorPiece): Tile => ({
  x: Math.floor(piece.centreX),
  y: Math.floor(piece.centreY),
});

function roomFrom(map: BattleMap, start: Tile): Tile[] {
  const seen = new Set<string>();
  const room: Tile[] = [];
  const open = [start];
  while (open.length > 0) {
    const tile = open.pop() ?? start;
    const key = `${tile.x},${tile.y}`;
    if (seen.has(key) || terrainAt(map, tile) !== 'floor') {
      continue;
    }
    seen.add(key);
    room.push(tile);
    open.push(...STEPS.map((step) => ({ x: tile.x + step.x, y: tile.y + step.y })));
  }
  return room;
}

function doorOf(map: BattleMap, room: readonly Tile[]): Tile | null {
  for (const tile of room) {
    for (const step of STEPS) {
      const next = { x: tile.x + step.x, y: tile.y + step.y };
      if (terrainAt(map, next) === 'door') {
        return next;
      }
    }
  }
  return null;
}

const found = new WeakMap<BattleMap, BedroomPlace[]>();

function bedroomsOn(map: BattleMap): BedroomPlace[] {
  const kept = found.get(map);
  if (kept) {
    return kept;
  }
  const decor = map.decor ?? [];
  const places = Array.from({ length: BEDROOMS }, (_, at) => at + 1).flatMap((bedroom) => {
    const role = (wanted: BedroomRole) =>
      decor.find((piece) => piece.bed?.bedroom === bedroom && piece.bed.role === wanted);
    const bed = role('bed');
    if (!bed) {
      return [];
    }
    const tiles = roomFrom(map, tileOf(bed));
    const wardrobe = role('wardrobe');
    return [
      {
        map: map.id,
        bedroom,
        tiles,
        door: doorOf(map, tiles),
        wardrobe: wardrobe ? tileOf(wardrobe) : null,
      },
    ];
  });
  found.set(map, places);
  return places;
}

export function homeBedrooms(state: GameState): BedroomPlace[] {
  return VEIN_HOME_MAPS.flatMap((id) => {
    const map = state.maps[id];
    return map ? bedroomsOn(map) : [];
  });
}

interface BedroomPlate {
  readonly id: string;
  readonly character: string;
  readonly tile: Tile;
}

function outside(door: Tile, room: readonly Tile[]): Tile {
  const inside = room.find((tile) => Math.abs(tile.x - door.x) + Math.abs(tile.y - door.y) === 1);
  return inside ? { x: 2 * door.x - inside.x, y: 2 * door.y - inside.y } : door;
}

export function bedroomPlates(state: GameState, map: BattleMap): BedroomPlate[] {
  return bedroomsOn(map).flatMap((place) => {
    const character = ownerOf(state, place.bedroom);
    if (!character || !place.door) {
      return [];
    }
    const door = place.door;
    const out = outside(door, place.tiles);
    const across = out.x === door.x ? { x: 1, y: 0 } : { x: 0, y: 1 };
    const beside = [
      { x: out.x + across.x, y: out.y + across.y },
      { x: out.x - across.x, y: out.y - across.y },
    ];
    const tile = beside.find((each) => terrainAt(map, each) === 'floor') ?? out;
    return [{ id: `plate_${map.id}_${place.bedroom}`, character, tile }];
  });
}

export function roomStyleOf(state: GameState, character: string | null): string {
  return (character && state.characters[character]?.room) || '';
}

export function roomStylesUnlocked(state: GameState): string[] {
  const owned = new Set([
    ...(state.home.crafted ?? []),
    ...Object.values(state.characters).flatMap((each) => each.owned ?? []),
  ]);
  return Object.values(state.looks)
    .filter((look) => look.kind === 'room' && owned.has(look.id) && isRoomStyle(look.style))
    .map((look) => look.style);
}

export function wardrobeBeside(state: GameState, character: string): number | null {
  const map = state.fight ? state.maps[state.fight.map] : undefined;
  if (!map || !inVeinHome(state)) {
    return null;
  }
  const place = bedroomsOn(map).find(
    (each) =>
      each.wardrobe !== null && exploringBeside(state, character, each.wardrobe, SERVICE_REACH),
  );
  return place?.bedroom ?? null;
}

export function wardrobeAt(map: BattleMap, tile: Tile): number | null {
  const place = bedroomsOn(map).find(
    (each) => each.wardrobe?.x === tile.x && each.wardrobe.y === tile.y,
  );
  return place?.bedroom ?? null;
}

export function atOwnWardrobe(state: GameState, character: string): boolean {
  const bedroom = bedroomOf(state, character);
  return bedroom !== null && wardrobeBeside(state, character) === bedroom;
}

export function mayRestyle(state: GameState, character: string, style: string): boolean {
  return (
    state.characters[character] !== undefined &&
    mayActFor(state, character) &&
    (style === '' || roomStylesUnlocked(state).includes(style)) &&
    (state.profile === 'master' || atOwnWardrobe(state, character))
  );
}

function restyled(state: GameState, character: string, style: string): GameState {
  const being = state.characters[character];
  if (!being || !mayRestyle(state, character, style) || roomStyleOf(state, character) === style) {
    return state;
  }
  const { room: _, ...plain } = being;
  return {
    ...state,
    characters: {
      ...state.characters,
      [character]: style === '' ? plain : { ...being, room: style },
    },
  };
}

export function reduceBedrooms(state: GameState, action: BedroomAction): GameState {
  if (action.type === 'setRoomStyle') {
    return restyled(state, action.character, action.style);
  }
  const now = bedroomOf(state, action.character);
  if (
    state.profile !== 'master' ||
    !state.characters[action.character] ||
    !isBedroom(action.bedroom) ||
    now === action.bedroom
  ) {
    return state;
  }
  const before = assigned(state);
  const other = ownerOf(state, action.bedroom);
  const bedrooms = Object.fromEntries(
    Object.entries(before).flatMap(([id, bedroom]) =>
      id === action.character
        ? [[id, action.bedroom]]
        : id === other
          ? now === null
            ? []
            : [[id, now]]
          : [[id, bedroom]],
    ),
  );
  return {
    ...state,
    home: {
      ...state.home,
      bedrooms: { ...bedrooms, [action.character]: action.bedroom },
    },
  };
}
