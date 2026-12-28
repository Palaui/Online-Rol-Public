import { characterStats, strideOf } from '../character/stats.ts';
import { D20, type Roll, withRoll } from '../dice/dice.ts';
import { withBondsBroken } from '../fight/boss.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  freeTiles,
  isDown,
  takesTurns,
  WAITING_FOR_INITIATIVE,
} from '../fight/fight.ts';
import { partySees } from '../fight/partySight.ts';
import { withSummons } from '../fight/summons.ts';
import { type BattleMap, canStand, footprint, type Tile, tileKey } from '../map/battleMap.ts';
import { distance } from '../map/pathing.ts';
import { armedTrapTiles } from '../map/traps.ts';
import { mayEnterVein } from '../world/vein.ts';
import { isFace } from './fightState.ts';
import { withTurnStart } from './fightWarnings.ts';
import type { GameState } from './gameState.ts';
import { marchingOrder } from './marching.ts';

export const MOST_FOE_COPIES = 9;

export interface MonsterGroup {
  readonly template: string;
  readonly count: number;
}

function roadOf(map: BattleMap): Tile | undefined {
  return map.exits
    .filter((exit) => exit.to === null && !exit.vein)
    .map((exit) => exit.tile)
    .sort((a, b) => a.x - b.x || a.y - b.y)[0];
}

function arrivalTiles(map: BattleMap, exploring: boolean): Tile[] {
  const vein = exploring ? map.exits.find((exit) => exit.vein)?.tile : undefined;
  const heart = vein ?? (exploring ? (map.entry ?? roadOf(map)) : undefined);
  const traps = armedTrapTiles(map);
  const safe = freeTiles(map, false).filter((tile) => !traps.has(tileKey(tile)));
  if (!heart) {
    return safe;
  }
  const exits = new Set(map.exits.map((exit) => tileKey(exit.tile)));
  return safe
    .filter((tile) => !exits.has(tileKey(tile)))
    .sort((a, b) => distance(a, heart) - distance(b, heart));
}

export function start(
  state: GameState,
  mapId: string,
  characters: readonly string[],
  monsters: readonly MonsterGroup[],
  exploring: boolean,
): GameState {
  const map = state.maps[mapId];
  const party = characters.flatMap((id) => {
    const character = state.characters[id];
    return character ? [character] : [];
  });
  const groupsFit = monsters.every(
    (group) =>
      group.template in state.monsters &&
      Number.isInteger(group.count) &&
      group.count >= 1 &&
      group.count <= MOST_FOE_COPIES,
  );
  if (
    state.fight ||
    !map ||
    party.length !== characters.length ||
    !groupsFit ||
    !mayEnterVein(state, mapId)
  ) {
    return state;
  }
  const sizeOf = (template: string) => state.monsters[template]?.size ?? 1;
  const standsOn = (template: string, tile: Tile) => {
    const monster = state.monsters[template];
    return monster !== undefined && canStand(map, tile, monster.size, strideOf(state, monster));
  };
  const placed = (state.progress.wonMaps.includes(mapId) ? [] : map.foes)
    .filter((foe) => standsOn(foe.template, foe.tile))
    .sort((a, b) => Number(a.hidden !== undefined) - Number(b.hidden !== undefined));
  const brought = monsters.flatMap((group) =>
    Array.from({ length: group.count }, () => ({ template: group.template })),
  );
  const all = [...placed, ...brought];
  const nameOf = (template: string) => state.monsters[template]?.name ?? '';
  const totals = new Map<string, number>();
  for (const foe of all) {
    totals.set(nameOf(foe.template), (totals.get(nameOf(foe.template)) ?? 0) + 1);
  }
  const counted = new Map<string, number>();
  const named = all.map((foe) => {
    const name = nameOf(foe.template);
    const number = (counted.get(name) ?? 0) + 1;
    counted.set(name, number);
    const suffix = (totals.get(name) ?? 0) > 1 ? ` ${number}` : '';
    return { ...foe, name: `${name}${suffix}` };
  });
  const placedKeys = new Set(
    placed.flatMap((foe) => footprint(foe.tile, sizeOf(foe.template)).map(tileKey)),
  );
  const leftTiles = arrivalTiles(map, exploring)
    .filter((tile) => !placedKeys.has(tileKey(tile)))
    .slice(0, party.length);
  const taken = new Set([...placedKeys, ...leftTiles.map(tileKey)]);
  const fromRight = freeTiles(map, true);
  const open = new Set(fromRight.map(tileKey));
  const rightTiles: Tile[] = [];
  for (const foe of brought) {
    const cover = (tile: Tile) => footprint(tile, sizeOf(foe.template)).map(tileKey);
    const spot = fromRight.find((tile) =>
      cover(tile).every((key) => open.has(key) && !taken.has(key)),
    );
    if (!spot) {
      return state;
    }
    rightTiles.push(spot);
    for (const key of cover(spot)) {
      taken.add(key);
    }
  }
  if (leftTiles.length < party.length) {
    return state;
  }
  const fresh = {
    wounds: 0,
    initiative: 0,
    moved: 0,
    acted: false,
    cooldowns: {},
    stunnedRound: 0,
  };
  const order = marchingOrder(
    state,
    party.map((character) => character.id),
  );
  const front = [...leftTiles].reverse();
  const tileOf = (id: string, index: number) =>
    exploring ? (front[order.indexOf(id)] ?? leftTiles[index]) : leftTiles[index];
  const fighters: Fighter[] = [
    ...party.map((character, index) => ({
      ...fresh,
      id: `fighter_${index + 1}`,
      name: character.name,
      side: 'party' as const,
      facing: 'right' as const,
      source: { kind: 'character' as const, id: character.id },
      tile: tileOf(character.id, index) ?? { x: 0, y: 0 },
    })),
    ...named.map((foe, index) => {
      const spot = index < placed.length ? placed[index] : undefined;
      return {
        ...fresh,
        id: `fighter_${party.length + index + 1}`,
        name: foe.name,
        side: 'foes' as const,
        facing: spot?.facing ?? ('left' as const),
        source: { kind: 'monster' as const, template: foe.template },
        tile: spot?.tile ?? rightTiles[index - placed.length] ?? { x: 0, y: 0 },
        ...(spot?.hidden ? { hidden: spot.hidden } : {}),
        ...(sizeOf(foe.template) > 1 ? { size: sizeOf(foe.template) } : {}),
      };
    }),
  ];
  return {
    ...state,
    viewingMap: mapId,
    fight: {
      map: mapId,
      round: 1,
      fighters,
      order: [],
      turn: WAITING_FOR_INITIATIVE,
      defeated: [],
      exploring,
      surprise: [],
    },
  };
}

export function rollInitiative(
  state: GameState,
  started: Fight,
  faces: Readonly<Record<string, number>>,
  at: number,
  reason: string,
): GameState {
  const fight = withBondsBroken(state, started);
  const standing = fight.fighters.filter(
    (fighter) => !isDown(state, fighter) && takesTurns(fight, fighter),
  );
  if (fight.turn !== WAITING_FOR_INITIATIVE || !standing.every((each) => isFace(faces[each.id]))) {
    return state;
  }
  const bonusOf = (fighter: Fighter) => {
    const being = beingOfFighter(state, fighter);
    return being ? characterStats(state, being).initiative.value : 0;
  };
  const rolled = standing.map((fighter) => ({
    fighter,
    bonus: bonusOf(fighter),
    initiative: (faces[fighter.id] ?? 0) + bonusOf(fighter),
  }));
  const ambushed = fight.surprise.length > 0;
  const side = (fighter: Fighter) => (ambushed && fighter.side === 'party' ? 0 : 1);
  const order = [...rolled]
    .sort(
      (a, b) =>
        side(a.fighter) - side(b.fighter) ||
        b.initiative - a.initiative ||
        b.bonus - a.bonus ||
        a.fighter.id.localeCompare(b.fighter.id),
    )
    .map((each) => each.fighter.id);
  const rolls: Roll[] = rolled.map((each) => ({
    who: each.fighter.name,
    at,
    reason,
    spec: { ...D20, modifier: each.bonus },
    faces: [faces[each.fighter.id] ?? 1],
    parts: each.bonus === 0 ? [] : [{ key: 'initiative', value: each.bonus }],
    ...(partySees(state, fight, each.fighter) ? {} : { unseen: true }),
  }));
  const fighters = fight.fighters.map((fighter) => {
    const found = rolled.find((each) => each.fighter.id === fighter.id);
    return { ...fighter, initiative: found?.initiative ?? 0 };
  });
  return withRoundBegun(
    { ...state, rolls: rolls.reduce<Roll[]>((all, roll) => withRoll(all, roll), [...state.rolls]) },
    { ...fight, fighters },
    order,
  );
}

export function keepsOrder(state: GameState, fight: Fight): boolean {
  return (
    fight.order.length > 0 &&
    fight.fighters
      .filter((fighter) => !isDown(state, fighter) && takesTurns(fight, fighter))
      .every((fighter) => fight.order.includes(fighter.id))
  );
}

export function withRoundBegun(
  state: GameState,
  fight: Fight,
  order: readonly string[],
): GameState {
  const ambushed = fight.surprise.length > 0;
  const fighters = fight.fighters.map((fighter) => ({
    ...fighter,
    moved: 0,
    acted: fight.surprise.includes(fighter.id),
  }));
  const called = withSummons(state, {
    ...fight,
    fighters,
    order,
    turn: 0,
    surprise: [],
    ...(ambushed ? { surpriseRound: fight.round } : {}),
  });
  const calledOrder = order.flatMap((id) => [
    id,
    ...(called.summoned.find((each) => each.boss === id)?.ids ?? []).filter(
      (each) => !order.includes(each),
    ),
  ]);
  const begun = { ...called.fight, order: calledOrder };
  const first = calledOrder.findIndex((id) => {
    const fighter = begun.fighters.find((each) => each.id === id);
    return fighter !== undefined && !isDown(state, fighter) && takesTurns(begun, fighter);
  });
  return withTurnStart({ ...state, fight: { ...begun, turn: Math.max(0, first) } });
}
