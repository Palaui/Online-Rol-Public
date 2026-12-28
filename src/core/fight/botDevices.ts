import { type BattleMap, type Tile, tileKey } from '../map/battleMap.ts';
import { deviceBeside } from '../map/devices.ts';
import { distance } from '../map/pathing.ts';
import { foundBy, isSprung } from '../map/secrets.ts';
import type { GameState } from '../state/gameState.ts';
import { type BossRules, bossRulesOf, devicesLeft, warnedAttacks } from './boss.ts';
import { besideTile } from './botPositioning.ts';
import { type Danger, type Plan, tilesOf } from './botShared.ts';
import { type Fight, type Fighter, isDown } from './fight.ts';
import { knowerOfFighter } from './foeRoutes.ts';

export function disarmTask(
  map: BattleMap,
  fighter: Fighter,
  reach: ReadonlyMap<string, number>,
): Plan | null {
  if (fighter.side !== 'party' || fighter.acted) {
    return null;
  }
  const knower = knowerOfFighter(fighter);
  const traps = map.secrets.filter(
    (secret) =>
      secret.kind === 'trap' &&
      !secret.hold &&
      (secret.disarm ?? 'near') === 'near' &&
      !isSprung(map, secret.id) &&
      foundBy(map, secret.id, knower),
  );
  const trap = [...traps].sort(
    (a, b) => distance(fighter.tile, a.tile) - distance(fighter.tile, b.tile),
  )[0];
  if (!trap) {
    return null;
  }
  if (besideTile(fighter.tile, trap.tile)) {
    return { move: null, attack: null, actsFirst: false, disarm: trap.tile };
  }
  let found: { tile: Tile; cost: number; gap: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    const gap = besideTile(tile, trap.tile) ? 0 : distance(tile, trap.tile);
    if (!found || gap < found.gap || (gap === found.gap && cost < found.cost)) {
      found = { tile, cost, gap };
    }
  }
  if (!found || tileKey(found.tile) === tileKey(fighter.tile)) {
    return null;
  }
  return {
    move: found.tile,
    attack: null,
    actsFirst: false,
    ...(found.gap === 0 ? { disarm: trap.tile } : {}),
  };
}

function usesDevices(rules: BossRules | undefined): boolean {
  return (
    rules?.shield === 'devices' ||
    rules?.summon?.untilDevices === true ||
    warnedAttacks(rules).some((attack) => attack.untilDevices === true)
  );
}

function needsDevices(state: GameState, fight: Fight): boolean {
  return fight.fighters.some(
    (each) => each.side === 'foes' && !isDown(state, each) && usesDevices(bossRulesOf(state, each)),
  );
}

export function deviceTask(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  reach: ReadonlyMap<string, number>,
  danger: Danger,
): Plan | null {
  if (fighter.side !== 'party' || fighter.acted || !needsDevices(state, fight)) {
    return null;
  }
  const party = fight.fighters.filter((each) => each.side === 'party' && !isDown(state, each));
  const mine = devicesLeft(state, fight).filter((device) => {
    const nearest = [...party].sort(
      (a, b) =>
        distance(a.tile, device.tile) - distance(b.tile, device.tile) || a.id.localeCompare(b.id),
    )[0];
    return nearest?.id === fighter.id;
  });
  const device = [...mine].sort(
    (a, b) => distance(fighter.tile, a.tile) - distance(fighter.tile, b.tile),
  )[0];
  if (!device) {
    return null;
  }
  if (deviceBeside(fighter.tile, device)) {
    return { move: null, attack: null, actsFirst: false, device: device.id };
  }
  let found: { tile: Tile; cost: number; gap: number; worth: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    const gap = deviceBeside(tile, device) ? 0 : distance(tile, device.tile);
    const worth = gap + danger(tile);
    if (!found || worth < found.worth || (worth === found.worth && cost < found.cost)) {
      found = { tile, cost, gap, worth };
    }
  }
  if (!found) {
    return null;
  }
  return {
    move: tileKey(found.tile) === tileKey(fighter.tile) ? null : found.tile,
    attack: null,
    actsFirst: false,
    ...(found.gap === 0 ? { device: device.id } : {}),
  };
}
