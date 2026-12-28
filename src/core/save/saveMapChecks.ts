import { isPortrait } from '../character/portrait.ts';
import { isHomeRoom } from '../home/homeLevels.ts';
import {
  isDisarmWay,
  isLoreStyle,
  isMapBelow,
  isTrapKind,
  MAP_STYLES,
  type MapStyle,
} from '../map/battleMap.ts';
import { challengesFit } from '../map/challenges.ts';
import { isDecorPiece } from '../map/decor.ts';
import { isWrittenDevice } from '../map/devices.ts';
import { isFloorCode } from '../map/floors.ts';
import { isExitDifficulty } from '../map/mapText.ts';
import { isPersonTrade, type LaterLine, laterLinesFit } from '../map/people.ts';
import { isPropKind } from '../map/props.ts';
import { roadFits } from '../map/roadEncounter.ts';
import { type Topic, topicsFit } from '../talk/topics.ts';
import { isPathGround } from '../world/pathGround.ts';
import { signFits } from '../world/places.ts';
import { DAY_PARTS, type DayPart } from '../world/sun.ts';

import {
  type Check,
  hasFields,
  isNumber,
  isRecord,
  isText,
  listOf,
  orEmpty,
  recordOf,
} from './saveCheckers.ts';

export const isBattleMap: Check = (value) =>
  hasFields(value, {
    id: isText,
    name: isText,
    width: isNumber,
    height: isNumber,
    style: (style) => MAP_STYLES.includes(style as MapStyle),
    tiles: isText,
    devices: (devices) =>
      devices === undefined ||
      listOf((device) => isText((device as { id?: unknown }).id) && isWrittenDevice(device))(
        devices,
      ),
    foes: listOf((foe) =>
      hasFields(foe, {
        template: isText,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        facing: (facing) => ['up', 'right', 'down', 'left'].includes(String(facing)),
      }),
    ),
    exits: listOf((exit) =>
      hasFields(exit, {
        id: isText,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        to: orEmpty(isText),
        hidden: (hidden) => hidden === undefined || isExitDifficulty(hidden),
        vein: (vein) => vein === undefined || vein === true,
        needs: (needs) => needs === undefined || isText(needs),
      }),
    ),
    roam: (roam) => roam === undefined || roam === true,
    rest: (rest) =>
      rest === undefined ||
      hasFields(rest, { x: isNumber, y: isNumber, width: isNumber, height: isNumber }),
    entry: (entry) => entry === undefined || hasFields(entry, { x: isNumber, y: isNumber }),
    stations: (stations) =>
      stations === undefined ||
      listOf((station) =>
        hasFields(station, {
          room: isHomeRoom,
          tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        }),
      )(stations),
    road: (road) => road === undefined || roadFits(road),
    below: (below) => below === undefined || isMapBelow(below),
    floors: (floors) =>
      floors === undefined ||
      (typeof floors === 'string' && [...floors].every((code) => isFloorCode(code))),
    decor: (decor) =>
      decor === undefined || (Array.isArray(decor) && decor.every((piece) => isDecorPiece(piece))),
    props: (props) =>
      props === undefined ||
      listOf((prop) =>
        hasFields(prop, {
          kind: isPropKind,
          tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        }),
      )(props),
    people: listOf((person) =>
      hasFields(person, {
        id: isText,
        name: isText,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        note: isText,
        healPrice: isNumber,
        unfixes: (unfixes) => typeof unfixes === 'boolean',
        exchanges: (exchanges) => exchanges === undefined || exchanges === true,
        trade: (trade) => trade === undefined || isPersonTrade(trade),
        reveals: (reveals) => reveals === undefined || listOf(isText)(reveals),
        vanishes: (vanishes) => vanishes === undefined || isNumber(vanishes),
        tames: (tames) =>
          tames === undefined || hasFields(tames, { mount: isText, tier: isNumber }),
        says: (says) => says === undefined || isText(says),
        waits: (waits) => waits === undefined || isText(waits),
        later: (later) => later === undefined || laterLinesFit(later as LaterLine[]),
        hours: (hours) => hours === undefined || DAY_PARTS.includes(hours as DayPart),
        topics: (topics) => topics === undefined || topicsFit(topics as Topic[]),
        challenges: (challenges) => challenges === undefined || challengesFit(challenges),
        portrait: (portrait) => portrait === undefined || isPortrait(portrait),
      }),
    ),
    vendors: listOf((vendor) =>
      hasFields(vendor, {
        id: isText,
        name: isText,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        facing: (facing) => ['up', 'right', 'down', 'left'].includes(String(facing)),
        says: (says) => says === undefined || isText(says),
        closesAtNight: (closes) => closes === undefined || closes === true,
        portrait: (portrait) => portrait === undefined || isPortrait(portrait),
        stock: listOf((item) =>
          hasFields(item, { piece: isRecord, price: isNumber, left: isNumber }),
        ),
        pool: (pool) =>
          pool === undefined ||
          hasFields(pool, {
            items: listOf((item) =>
              hasFields(item, { piece: isRecord, price: isNumber, left: isNumber }),
            ),
            count: isNumber,
          }),
      }),
    ),
    secrets: listOf((secret) =>
      hasFields(secret, {
        id: isText,
        kind: isText,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        difficulty: isNumber,
        damage: isNumber,
        size: isNumber,
        links: listOf(isText),
        contents: listOf(isRecord),
        teaches: (teaches) =>
          teaches === undefined || hasFields(teaches, { family: isText, upTo: isNumber }),
        style: (style) => style === undefined || isLoreStyle(style),
        trap: (trap) => trap === undefined || isTrapKind(trap),
        disarm: (disarm) => disarm === undefined || isDisarmWay(disarm),
        hold: (hold) => hold === undefined || typeof hold === 'boolean',
      }),
    ),
    found: recordOf(listOf(isText)),
    sprung: listOf(isText),
  }) &&
  isRecord(value) &&
  typeof value.tiles === 'string' &&
  value.tiles.length === Number(value.width) * Number(value.height);

export const isWorld: Check = (value) =>
  hasFields(value, {
    name: isText,
    width: isNumber,
    height: isNumber,
    tiles: isText,
    rivers: listOf((river) =>
      hasFields(river, {
        id: isText,
        cells: listOf((cell) => hasFields(cell, { x: isNumber, y: isNumber })),
      }),
    ),
  }) &&
  isRecord(value) &&
  typeof value.tiles === 'string' &&
  value.tiles.length === Number(value.width) * Number(value.height);

export const isPlace: Check = (value) =>
  hasFields(value, {
    id: isText,
    name: isText,
    kind: isText,
    tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
    description: isText,
    notes: isText,
    discovered: (discovered) => typeof discovered === 'boolean',
    maps: listOf(isText),
    sign: signFits,
  });

export const isWorldPath: Check = (value) =>
  hasFields(value, {
    id: isText,
    from: isText,
    to: isText,
    minutes: isNumber,
    discovered: (discovered) => typeof discovered === 'boolean',
    hidden: (hidden) => hidden === undefined || typeof hidden === 'boolean',
    ground: (ground) => ground === undefined || isPathGround(ground),
  });

export const isFight: Check = (value) =>
  hasFields(value, {
    map: isText,
    round: isNumber,
    firstRound: (first) => first === undefined || isNumber(first),
    restRooms: (rooms) => rooms === undefined || listOf(isText)(rooms),
    announced: (announced) =>
      announced === undefined ||
      hasFields(announced, {
        fighter: isText,
        skillName: isText,
        target: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
      }),
    surprise: listOf(isText),
    fighters: listOf((fighter) =>
      hasFields(fighter, {
        id: isText,
        name: isText,
        side: (side) => side === 'party' || side === 'foes',
        source: isRecord,
        tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
        facing: (facing) => ['up', 'right', 'down', 'left'].includes(String(facing)),
        stunnedRound: isNumber,
        wounds: isNumber,
        initiative: isNumber,
        moved: isNumber,
        acted: (acted) => typeof acted === 'boolean',
        cooldowns: recordOf(isNumber),
        trail: (trail) =>
          trail === undefined ||
          listOf((step) =>
            hasFields(step, {
              tile: (tile) => hasFields(tile, { x: isNumber, y: isNumber }),
              facing: (facing) => ['up', 'right', 'down', 'left'].includes(String(facing)),
              moved: isNumber,
            }),
          )(trail),
      }),
    ),
    order: listOf(isText),
    turn: isNumber,
    defeated: listOf(isText),
    exploring: (exploring) => typeof exploring === 'boolean',
  });
