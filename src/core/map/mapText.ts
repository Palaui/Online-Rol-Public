import type { Vendor } from '../shops/shops.ts';
import type { NewPiece } from '../state/actions.ts';
import { type Topic, topicsFit } from '../talk/topics.ts';
import { DAY_PARTS, type DayPart } from '../world/sun.ts';
import {
  type BattleMap,
  canWalk,
  FACINGS,
  type Facing,
  isDisarmWay,
  isLoreStyle,
  isMapBelow,
  isTrapKind,
  LONGEST_MAP_NAME,
  MAP_STYLES,
  type MapBelow,
  type MapExit,
  type MapProblem,
  type MapStyle,
  PLAIN_MAP_STYLE,
  type PlacedFoe,
  SECRET_KINDS,
  type Secret,
  type SecretKind,
  sizeFits,
  TERRAIN_BY_CODE,
  terrainAt,
} from './battleMap.ts';
import { challengesFit } from './challenges.ts';
import { type DecorPiece, isDecorPiece, MOST_DECOR } from './decor.ts';
import { devicesFrom, isWrittenDevice, type WrittenDevice } from './devices.ts';
import { floorsFit } from './floors.ts';
import { isPersonTrade, type LaterLine, laterLinesFit, type Person } from './people.ts';
import { isPropKind, type MapProp, propFitsGround } from './props.ts';
import { type RoadEncounter, roadFits } from './roadEncounter.ts';
import {
  HIGHEST_SECRET_DIFFICULTY,
  LONGEST_MARK_TEXT,
  LOWEST_SECRET_DIFFICULTY,
} from './secrets.ts';

function mapRows(map: BattleMap): string[] {
  return Array.from({ length: map.height }, (_, row) =>
    map.tiles.slice(row * map.width, (row + 1) * map.width),
  );
}

export interface MapText {
  readonly name: string;
  readonly style?: MapStyle;
  readonly roam?: boolean;
  readonly road?: RoadEncounter;
  readonly below?: MapBelow;
  readonly rows: readonly string[];
  readonly foes?: readonly PlacedFoe[];
  readonly vendors?: readonly WrittenVendor[];
  readonly people?: readonly WrittenPerson[];
  readonly exits?: readonly Omit<MapExit, 'id'>[];
  readonly secrets?: readonly WrittenSecret[];
  readonly props?: readonly MapProp[];
  readonly decor?: readonly Omit<DecorPiece, 'id'>[];
  readonly floors?: readonly string[];
  readonly devices?: readonly WrittenDevice[];
}

function isWrittenProp(value: unknown): value is MapProp {
  const { kind, tile } = (value ?? {}) as Record<string, unknown>;
  const spot = (tile ?? {}) as Record<string, unknown>;
  return isPropKind(kind) && Number.isInteger(spot.x) && Number.isInteger(spot.y);
}

function isWrittenExit(value: unknown): value is Omit<MapExit, 'id'> {
  const { tile, to, hidden, vein, needs } = (value ?? {}) as Record<string, unknown>;
  const spot = (tile ?? {}) as Record<string, unknown>;
  return (
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y) &&
    (to === null || typeof to === 'string') &&
    (hidden === undefined || isExitDifficulty(hidden)) &&
    (vein === undefined || vein === true) &&
    (needs === undefined || typeof needs === 'string')
  );
}

export function isExitDifficulty(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= LOWEST_SECRET_DIFFICULTY &&
    value <= HIGHEST_SECRET_DIFFICULTY
  );
}

type WrittenVendor = Omit<Vendor, 'id'>;
type WrittenPerson = Omit<Person, 'id' | 'healPrice' | 'unfixes'> & {
  readonly healPrice?: number;
  readonly unfixes?: boolean;
};

function isWrittenPerson(value: unknown): value is WrittenPerson {
  const {
    name,
    tile,
    note,
    healPrice,
    unfixes,
    exchanges,
    trade,
    says,
    hours,
    topics,
    challenges,
    waits,
    reveals,
    later,
  } = (value ?? {}) as Record<string, unknown>;
  const spot = (tile ?? {}) as Record<string, unknown>;
  return (
    (unfixes === undefined || typeof unfixes === 'boolean') &&
    (exchanges === undefined || exchanges === true) &&
    (trade === undefined || isPersonTrade(trade)) &&
    (says === undefined || typeof says === 'string') &&
    (hours === undefined || DAY_PARTS.includes(hours as DayPart)) &&
    (topics === undefined || topicsFit(topics as Topic[])) &&
    (challenges === undefined || challengesFit(challenges)) &&
    (waits === undefined || typeof waits === 'string') &&
    (later === undefined || laterLinesFit(later as LaterLine[])) &&
    (reveals === undefined ||
      (Array.isArray(reveals) && reveals.every((place) => typeof place === 'string'))) &&
    (healPrice === undefined || Number.isInteger(healPrice)) &&
    typeof name === 'string' &&
    typeof note === 'string' &&
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y)
  );
}

function isWrittenVendor(value: unknown): value is WrittenVendor {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { name, tile, facing, stock } = value as Record<string, unknown>;
  const spot = tile as Record<string, unknown> | null;
  return (
    typeof name === 'string' &&
    typeof spot === 'object' &&
    spot !== null &&
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y) &&
    FACINGS.includes(facing as Facing) &&
    Array.isArray(stock) &&
    stock.every((item: unknown) => {
      const { piece, price, left } = (item ?? {}) as Record<string, unknown>;
      const bag = (piece ?? {}) as Record<string, unknown>;
      const isBag =
        (bag.kind === 'bag' && Number.isInteger(bag.slots)) ||
        (bag.kind === 'mount' && typeof bag.mount === 'string') ||
        (bag.kind === 'rumour' &&
          (bag.about === 'place' || bag.about === 'monsterFamily') &&
          typeof bag.id === 'string') ||
        (bag.kind === 'look' && typeof bag.look === 'string');
      return Number.isInteger(price) && Number.isInteger(left) && (isNewPiece(piece) || isBag);
    })
  );
}

type WrittenSecret = Pick<Secret, 'kind' | 'tile' | 'difficulty'> &
  Partial<
    Pick<Secret, 'damage' | 'size' | 'contents' | 'text' | 'style' | 'trap' | 'disarm' | 'hold'>
  > & {
    readonly links?: readonly number[];
  };

function isNewPiece(value: unknown): value is NewPiece {
  const what = (value ?? {}) as Record<string, unknown>;
  return (
    (what.kind === 'gem' && typeof what.gem === 'string') ||
    (what.kind === 'weapon' &&
      typeof what.weapon === 'string' &&
      (what.gems === undefined ||
        (Array.isArray(what.gems) && what.gems.every((gem) => typeof gem === 'string')))) ||
    (what.kind === 'device' && Number.isInteger(what.copies))
  );
}

function isWrittenSecret(value: unknown): value is WrittenSecret {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { kind, tile, difficulty, contents, style, trap, disarm, hold } = value as Record<
    string,
    unknown
  >;
  const spot = tile as Record<string, unknown> | null;
  return (
    (contents === undefined || (Array.isArray(contents) && contents.every(isNewPiece))) &&
    SECRET_KINDS.includes(kind as SecretKind) &&
    typeof spot === 'object' &&
    spot !== null &&
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y) &&
    Number.isInteger(difficulty) &&
    (style === undefined || isLoreStyle(style)) &&
    (trap === undefined || isTrapKind(trap)) &&
    (disarm === undefined || isDisarmWay(disarm)) &&
    (hold === undefined || typeof hold === 'boolean')
  );
}

function isPlacedFoe(value: unknown): value is PlacedFoe {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { template, tile, facing, hidden } = value as Record<string, unknown>;
  const spot = tile as Record<string, unknown> | null;
  return (
    (hidden === undefined || Number.isInteger(hidden)) &&
    typeof template === 'string' &&
    typeof spot === 'object' &&
    spot !== null &&
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y) &&
    FACINGS.includes(facing as Facing)
  );
}

export function readMapText(written: string): MapText | MapProblem {
  let data: unknown;
  try {
    data = JSON.parse(written);
  } catch {
    return 'bad_text';
  }
  if (typeof data !== 'object' || data === null) {
    return 'bad_text';
  }
  const {
    name,
    style,
    roam,
    road,
    below,
    rows,
    foes,
    vendors,
    people,
    exits,
    secrets,
    props,
    decor,
    floors,
    devices,
  } = data as {
    devices?: unknown;
    below?: unknown;
    roam?: unknown;
    road?: unknown;
    floors?: unknown;
    props?: unknown;
    decor?: unknown;
    exits?: unknown;
    name?: unknown;
    style?: unknown;
    rows?: unknown;
    foes?: unknown;
    vendors?: unknown;
    people?: unknown;
    secrets?: unknown;
  };
  if (secrets !== undefined && (!Array.isArray(secrets) || !secrets.every(isWrittenSecret))) {
    return 'bad_text';
  }
  if (devices !== undefined && (!Array.isArray(devices) || !devices.every(isWrittenDevice))) {
    return 'bad_text';
  }
  if (!Array.isArray(rows) || !rows.every((row) => typeof row === 'string')) {
    return 'bad_text';
  }
  if (style !== undefined && !MAP_STYLES.includes(style as MapStyle)) {
    return 'bad_text';
  }
  if (roam !== undefined && typeof roam !== 'boolean') {
    return 'bad_text';
  }
  if (road !== undefined && !roadFits(road)) {
    return 'bad_text';
  }
  if (below !== undefined && !isMapBelow(below)) {
    return 'bad_text';
  }
  if (foes !== undefined && (!Array.isArray(foes) || !foes.every(isPlacedFoe))) {
    return 'bad_text';
  }
  if (people !== undefined && (!Array.isArray(people) || !people.every(isWrittenPerson))) {
    return 'bad_text';
  }
  if (vendors !== undefined && (!Array.isArray(vendors) || !vendors.every(isWrittenVendor))) {
    return 'bad_text';
  }
  if (exits !== undefined && (!Array.isArray(exits) || !exits.every(isWrittenExit))) {
    return 'bad_text';
  }
  if (props !== undefined && (!Array.isArray(props) || !props.every(isWrittenProp))) {
    return 'bad_text';
  }
  if (
    floors !== undefined &&
    (!Array.isArray(floors) ||
      !floorsFit(floors.join(''), (rows as string[])[0]?.length ?? 0, (rows as string[]).length))
  ) {
    return 'bad_text';
  }
  if (
    decor !== undefined &&
    (!Array.isArray(decor) ||
      decor.length > MOST_DECOR ||
      !decor.every((piece) => isDecorPiece({ ...piece, id: 'decor' })))
  ) {
    return 'bad_text';
  }
  const text = {
    name: typeof name === 'string' ? name.trim() : '',
    ...(style === undefined ? {} : { style: style as MapStyle }),
    ...(roam === true ? { roam: true } : {}),
    ...(road === undefined ? {} : { road }),
    ...(isMapBelow(below) ? { below: { map: below.map, x: below.x, y: below.y } } : {}),
    rows,
    ...(foes === undefined ? {} : { foes: foes as PlacedFoe[] }),
    ...(vendors === undefined ? {} : { vendors: vendors as WrittenVendor[] }),
    ...(people === undefined ? {} : { people: people as WrittenPerson[] }),
    ...(exits === undefined ? {} : { exits: exits as Omit<MapExit, 'id'>[] }),
    ...(secrets === undefined ? {} : { secrets: secrets as WrittenSecret[] }),
    ...(props === undefined
      ? {}
      : {
          props: (props as MapProp[]).map(({ kind, tile }) => ({
            kind,
            tile: { x: tile.x, y: tile.y },
          })),
        }),
    ...(floors === undefined ? {} : { floors: floors as string[] }),
    ...(devices === undefined ? {} : { devices: devices as WrittenDevice[] }),
    ...(decor === undefined
      ? {}
      : {
          decor: (decor as DecorPiece[]).map(
            ({ piece, centreX, centreY, angle, scale, flip, layer }) => ({
              piece,
              centreX,
              centreY,
              angle,
              scale,
              flip,
              layer,
            }),
          ),
        }),
  };
  return mapTextProblem(text) ?? text;
}

export function mapTextProblem(text: MapText): MapProblem | null {
  if (text.name.trim().length === 0 || text.name.trim().length > LONGEST_MAP_NAME) {
    return 'name_missing';
  }
  const width = text.rows[0]?.length ?? 0;
  if (!sizeFits(width, text.rows.length) || text.rows.some((row) => row.length !== width)) {
    return 'size_out_of_range';
  }
  if (text.rows.some((row) => [...row].some((code) => !(code in TERRAIN_BY_CODE)))) {
    return 'unknown_terrain';
  }
  return null;
}

export function mapFromText(id: string, text: MapText): BattleMap {
  const map: BattleMap = {
    id,
    name: text.name,
    style: text.style ?? PLAIN_MAP_STYLE,
    width: text.rows[0]?.length ?? 0,
    height: text.rows.length,
    tiles: text.rows.join(''),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    found: {},
    sprung: [],
    ...(text.roam ? { roam: true } : {}),
    ...(text.road ? { road: text.road } : {}),
    ...(text.below ? { below: text.below } : {}),
  };
  return {
    ...map,
    foes: (text.foes ?? []).filter((foe) => canWalk(terrainAt(map, foe.tile))),
    exits: (text.exits ?? [])
      .filter((exit) => canWalk(terrainAt(map, exit.tile)))
      .map((exit, index) => ({
        id: `exit_${index + 1}`,
        tile: exit.tile,
        to: exit.to,
        ...(exit.hidden ? { hidden: exit.hidden } : {}),
        ...(exit.vein ? { vein: true as const } : {}),
      })),
    vendors: (text.vendors ?? [])
      .filter((vendor) => canWalk(terrainAt(map, vendor.tile)))
      .map((vendor, index) => ({ id: `vendor_${index + 1}`, ...vendor })),
    people: (text.people ?? [])
      .filter((person) => canWalk(terrainAt(map, person.tile)))
      .map((person, index) => ({
        id: `person_${index + 1}`,
        name: person.name,
        tile: person.tile,
        note: person.note,
        healPrice: person.healPrice ?? 0,
        unfixes: person.unfixes ?? false,
        ...(person.exchanges ? { exchanges: true as const } : {}),
        ...(person.trade ? { trade: person.trade } : {}),
        ...(person.says ? { says: person.says } : {}),
        ...(person.waits ? { waits: person.waits } : {}),
        ...(person.later ? { later: person.later } : {}),
        ...(person.reveals ? { reveals: person.reveals } : {}),
        ...(person.challenges ? { challenges: person.challenges } : {}),
        ...(person.topics ? { topics: person.topics } : {}),
        ...(person.hours && person.hours !== 'any' ? { hours: person.hours } : {}),
      })),
    ...(text.props
      ? {
          props: text.props.filter((prop, index, all) => {
            const ground = terrainAt(map, prop.tile);
            return (
              ground !== null &&
              propFitsGround(prop.kind, ground === 'wall', canWalk(ground)) &&
              all.findIndex(
                (each) => each.tile.x === prop.tile.x && each.tile.y === prop.tile.y,
              ) === index
            );
          }),
        }
      : {}),
    ...(text.floors ? { floors: text.floors.join('') } : {}),
    ...(text.devices && text.devices.length > 0 ? { devices: devicesFrom(text.devices) } : {}),
    ...(text.decor && text.decor.length > 0
      ? { decor: text.decor.map((piece, index) => ({ ...piece, id: `decor_${index + 1}` })) }
      : {}),
    secrets: (text.secrets ?? []).map((secret, index) => ({
      id: `secret_${index + 1}`,
      kind: secret.kind,
      tile: secret.tile,
      difficulty: secret.difficulty,
      damage: secret.damage ?? 0,
      size: secret.size ?? 0,
      links: (secret.links ?? []).map((link) => `secret_${link}`),
      contents: secret.kind === 'chest' ? (secret.contents ?? []) : [],
      ...(secret.kind === 'mark' && typeof secret.text === 'string'
        ? { text: secret.text.slice(0, LONGEST_MARK_TEXT) }
        : {}),
      ...(secret.kind === 'mark' && secret.style ? { style: secret.style } : {}),
      ...(secret.kind === 'trap' && secret.trap ? { trap: secret.trap } : {}),
      ...(secret.kind === 'trap' && secret.disarm ? { disarm: secret.disarm } : {}),
      ...(secret.kind === 'trap' && secret.trap === 'plate' && secret.hold ? { hold: true } : {}),
    })),
  };
}

export function mapToText(map: BattleMap): string {
  return JSON.stringify(
    {
      name: map.name,
      style: map.style,
      ...(map.roam ? { roam: true } : {}),
      ...(map.road ? { road: map.road } : {}),
      ...(map.below ? { below: map.below } : {}),
      rows: mapRows(map),
      ...(map.foes.length > 0 ? { foes: map.foes } : {}),
      ...(map.exits.length > 0 ? { exits: map.exits.map(({ id: _, ...exit }) => exit) } : {}),
      ...(map.vendors.length > 0
        ? { vendors: map.vendors.map(({ id: _, ...vendor }) => vendor) }
        : {}),
      ...(map.people.length > 0
        ? {
            people: map.people.map(({ id: _, healPrice, unfixes, ...person }) => ({
              ...person,
              ...(healPrice > 0 ? { healPrice } : {}),
              ...(unfixes ? { unfixes } : {}),
            })),
          }
        : {}),
      ...((map.props ?? []).length > 0 ? { props: map.props } : {}),
      ...(map.floors ? { floors: mapRows({ ...map, tiles: map.floors }) } : {}),
      ...((map.devices ?? []).length > 0
        ? { devices: (map.devices ?? []).map(({ id: _, ...device }) => device) }
        : {}),
      ...((map.decor ?? []).length > 0
        ? { decor: (map.decor ?? []).map(({ id: _, ...piece }) => piece) }
        : {}),
      ...(map.secrets.length > 0
        ? {
            secrets: map.secrets.map(({ id: _, links, contents, ...secret }) => ({
              ...secret,
              ...(contents.length > 0 ? { contents } : {}),
              links: links.map((link) => map.secrets.findIndex((each) => each.id === link) + 1),
            })),
          }
        : {}),
    },
    null,
    2,
  );
}
