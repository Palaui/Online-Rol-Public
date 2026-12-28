import { characterStats } from '../character/stats.ts';
import { chargeLane } from '../fight/attackReach.ts';
import type { WarnedAttack } from '../fight/boss.ts';
import {
  beingOfFighter,
  currentFighter,
  type Fight,
  type Fighter,
  fighterAt,
  fighterTiles,
  isDown,
  takenTiles,
} from '../fight/fight.ts';
import { GROUND_ROUNDS, withGround } from '../fight/ground.ts';
import {
  WARNED_COOLDOWN,
  WARNED_STRUCK,
  type Warning,
  warningAttack,
  warningsOf,
} from '../fight/warnings.ts';
import {
  type BattleMap,
  canWalk,
  chebyshev,
  type Tile,
  terrainAt,
  tileKey,
} from '../map/battleMap.ts';
import { fireTakes } from '../world/weather.ts';
import { withFight, withFighter, withHealthChange } from './fightState.ts';
import type { GameState } from './gameState.ts';

function fullMove(state: GameState, fighter: Fighter): number {
  const being = beingOfFighter(state, fighter);
  return being
    ? Math.max(fighter.moved, characterStats(state, being).movement.value)
    : fighter.moved;
}

function blowOn(state: GameState, target: Fighter, damage: number): number {
  const being = beingOfFighter(state, target);
  const reduction = being ? characterStats(state, being).damageReduction.value : 0;
  return Math.max(1, damage - reduction);
}

function pushedTo(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  from: Tile,
  target: Fighter,
  steps: number,
): Tile {
  const stepX = Math.sign(target.tile.x - from.x);
  const stepY = Math.sign(target.tile.y - from.y);
  const taken = takenTiles(state, fight, target.id);
  let tile = target.tile;
  for (let step = 0; step < steps && (stepX !== 0 || stepY !== 0); step += 1) {
    const next = { x: tile.x + stepX, y: tile.y + stepY };
    if (!canWalk(terrainAt(map, next)) || taken.has(tileKey(next))) {
      break;
    }
    tile = next;
  }
  return tile;
}

function gap(from: Tile, to: Tile): number {
  return chebyshev(from, to);
}

function nearestBodyTile(boss: Fighter, tile: Tile): Tile {
  const steps = (from: Tile) => Math.abs(from.x - tile.x) + Math.abs(from.y - tile.y);
  return (
    [...fighterTiles(boss)].sort((a, b) => gap(a, tile) - gap(b, tile) || steps(a) - steps(b))[0] ??
    boss.tile
  );
}

function pulledTo(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  boss: Fighter,
  target: Fighter,
  steps: number,
): Tile {
  const taken = takenTiles(state, fight, target.id);
  let tile = target.tile;
  for (let step = 0; step < steps; step += 1) {
    const here = tile;
    const near = nearestBodyTile(boss, here);
    if (gap(near, here) <= 1) {
      break;
    }
    const next = { x: here.x + Math.sign(near.x - here.x), y: here.y + Math.sign(near.y - here.y) };
    if (!canWalk(terrainAt(map, next)) || taken.has(tileKey(next))) {
      break;
    }
    tile = next;
  }
  return tile;
}

function strikes(warned: WarnedAttack, boss: Fighter, target: Fighter): boolean {
  return warned.everyone === true ? target.id !== boss.id : target.side !== boss.side;
}

function hurtOn(
  state: GameState,
  fight: Fight,
  tiles: readonly Tile[],
  boss: Fighter,
  warned: WarnedAttack,
): { state: GameState; fight: Fight; struck: Fighter[] } {
  const keys = new Set(tiles.map(tileKey));
  const struck = fight.fighters.filter(
    (each) => strikes(warned, boss, each) && !isDown(state, each) && keys.has(tileKey(each.tile)),
  );
  const damage = warned.damage;
  let next = state;
  let nextFight = fight;
  for (const target of struck) {
    const changed = withHealthChange(next, nextFight, target.id, blowOn(next, target, damage));
    next = changed.state;
    nextFight = changed.fight;
  }
  return { state: next, fight: nextFight, struck };
}

function landing(state: GameState, fight: Fight, map: BattleMap, warning: Warning, boss: Fighter) {
  const spots = warning.target ? [warning.target, ...warning.tiles] : warning.tiles;
  return (
    spots.find(
      (tile) =>
        canWalk(terrainAt(map, tile)) &&
        (fighterAt(state, fight, tile) === undefined ||
          fighterAt(state, fight, tile)?.id === boss.id),
    ) ?? boss.tile
  );
}

function struckBy(state: GameState, fight: Fight, boss: Fighter, warning: Warning): GameState {
  const map = state.maps[fight.map];
  const warned = warningAttack(state, boss, warning);
  const cleared: Fight = {
    ...fight,
    warnings: warningsOf(fight).filter((each) => each !== warning),
  };
  if (!map || !warned) {
    return withFight(state, cleared);
  }
  const spent: Fighter = {
    ...boss,
    acted: warned.kind === 'lane' || warned.kind === 'dive',
    cooldowns: {
      ...boss.cooldowns,
      [WARNED_COOLDOWN]: fight.round + warned.every,
      [WARNED_STRUCK]: (boss.cooldowns[WARNED_STRUCK] ?? 0) + 1,
    },
  };
  if (warned.kind === 'lane') {
    const facing = warning.facing ?? boss.facing;
    const lane = chargeLane(state, cleared, map, { ...boss, facing }, warned.reach);
    const ran: Fighter = {
      ...spent,
      facing,
      tile: lane.path[lane.path.length - 1] ?? boss.tile,
      moved: fullMove(state, boss),
      ...(lane.wall && !warned.steady
        ? { stunnedRound: fight.round + 1, vulnerableUntil: fight.round + 1 }
        : {}),
    };
    const moved = withFighter(cleared, ran);
    if (!lane.struck || !strikes(warned, boss, lane.struck)) {
      return withFight(state, moved);
    }
    const hit = withHealthChange(
      state,
      moved,
      lane.struck.id,
      blowOn(state, lane.struck, warned.damage),
    );
    return withFight(hit.state, hit.fight);
  }
  if (warned.kind === 'dive') {
    const landed: Fighter = {
      ...spent,
      tile: landing(state, cleared, map, warning, boss),
      moved: fullMove(state, boss),
      groundedUntil: fight.round + 1,
    };
    const hurt = hurtOn(state, withFighter(cleared, landed), warning.tiles, boss, warned);
    return withFight(hurt.state, hurt.fight);
  }
  const hurt = hurtOn(state, withFighter(cleared, spent), warning.tiles, boss, warned);
  if (!warned.push && !warned.pull) {
    return withFight(hurt.state, hurt.fight);
  }
  let pushedFight = hurt.fight;
  for (const target of hurt.struck) {
    const now = pushedFight.fighters.find((each) => each.id === target.id);
    if (now && !isDown(hurt.state, now)) {
      const to = warned.pull
        ? pulledTo(hurt.state, pushedFight, map, boss, now, warned.pull)
        : pushedTo(
            hurt.state,
            pushedFight,
            map,
            nearestBodyTile(boss, now.tile),
            now,
            warned.push ?? 0,
          );
      pushedFight = withFighter(pushedFight, { ...now, tile: to });
    }
  }
  return withFight(hurt.state, pushedFight);
}

function strike(state: GameState, fight: Fight, boss: Fighter, warning: Warning): GameState {
  const after = struckBy(state, fight, boss, warning);
  const leaves = warningAttack(state, boss, warning)?.leaves;
  const map = after.maps[fight.map];
  if (!leaves || !map || !after.fight || (leaves === 'fire' && !fireTakes(after))) {
    return after;
  }
  const marked = withGround(map, warning.tiles, leaves, fight.round + GROUND_ROUNDS);
  return { ...after, maps: { ...after.maps, [map.id]: marked } };
}

export function withTurnStart(state: GameState): GameState {
  const fight = state.fight;
  const boss = fight && currentFighter(fight);
  if (!fight || !boss) {
    return state;
  }
  const dropped = warningsOf(fight).filter((warning) => {
    const by = fight.fighters.find((each) => each.id === warning.by);
    return !by || isDown(state, by);
  });
  const kept: Fight =
    dropped.length > 0
      ? { ...fight, warnings: warningsOf(fight).filter((each) => !dropped.includes(each)) }
      : fight;
  const warning = warningsOf(kept).find((each) => each.by === boss.id);
  if (!warning || isDown(state, boss)) {
    return kept === fight ? state : withFight(state, kept);
  }
  return strike(state, kept, boss, warning);
}
