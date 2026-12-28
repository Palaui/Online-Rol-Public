import { characterStats } from '../character/stats.ts';
import { movesUser, type Stride } from '../gems/gems.ts';
import { type BattleMap, canStand, chebyshev, type Tile, tileKey } from '../map/battleMap.ts';
import { distance, reachable } from '../map/pathing.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { attackChoicesOf, weaponryOf } from './attackChoices.ts';
import { aimTiles, chargeLane } from './attackReach.ts';
import { mindOf } from './behaviours.ts';
import {
  type Danger,
  type GapOf,
  gapTo,
  isBackline,
  type Plan,
  type Ready,
  SAFE,
  SIDES,
  tilesOf,
  type Walking,
} from './botShared.ts';
import {
  beingOfFighter,
  type Facing,
  type Fight,
  type Fighter,
  facingToward,
  fighterHealth,
  fighterSize,
  isDown,
} from './fight.ts';
import { nextWarned, warnsThisTurn } from './warnings.ts';

function closest(
  options: readonly { tile: Tile; cost: number }[],
  gapOf: GapOf,
  danger: Danger = SAFE,
) {
  let found: { tile: Tile; gap: number; cost: number; risk: number } | null = null;
  for (const { tile, cost } of options) {
    const gap = gapOf(tile);
    if (gap === Number.POSITIVE_INFINITY) {
      continue;
    }
    const risk = danger(tile);
    const better =
      !found ||
      risk < found.risk ||
      (risk === found.risk && (gap < found.gap || (gap === found.gap && cost < found.cost)));
    if (better) {
      found = { tile, gap, cost, risk };
    }
  }
  return found;
}

export function approach(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  budget: number,
  ready: readonly Ready[],
  walking: Walking,
  danger: Danger,
  reach: ReadonlyMap<string, number>,
): Plan {
  const { seen, avoided, stride, size, gapOf } = walking;
  const walkFrom = (from: Tile, steps: number) =>
    closest(tilesOf(reachable(seen, from, steps, avoided, stride, size)), gapOf, danger);
  const walked = closest(tilesOf(reach), gapOf, danger);
  let best: Plan = {
    move: walked && tileKey(walked.tile) !== tileKey(fighter.tile) ? walked.tile : null,
    attack: null,
    actsFirst: false,
  };
  let bestGap = walked?.gap ?? gapOf(fighter.tile);
  if (fighter.acted) {
    return best;
  }
  for (const { choice, weaponry } of ready) {
    const { effect, distance: extra } = weaponry.skill;
    if (!movesUser(effect)) {
      continue;
    }
    const landing =
      effect === 'dash'
        ? { tile: fighter.tile, steps: budget + extra }
        : (() => {
            const jump = closest(
              aimTiles(state, fight, map, fighter, weaponry).map((tile) => ({ tile, cost: 0 })),
              gapOf,
            );
            return jump && { tile: jump.tile, steps: budget };
          })();
    if (!landing) {
      continue;
    }
    const after = walkFrom(landing.tile, landing.steps);
    if (after && after.risk <= (walked?.risk ?? 0) && after.gap < bestGap) {
      bestGap = after.gap;
      best = {
        move: tileKey(after.tile) === tileKey(landing.tile) ? null : after.tile,
        attack: { choice, target: landing.tile },
        actsFirst: true,
      };
    }
  }
  return best;
}

export function chargeAim(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  being: Character,
  reach: ReadonlyMap<string, number>,
  foes: readonly Fighter[],
): Plan | null {
  const charge = attackChoicesOf(state, being)
    .map((choice) => weaponryOf(state, being, choice))
    .find((weaponry) => weaponry?.skill.effect === 'charge');
  const warned = nextWarned(state, fighter);
  const length =
    warned?.kind === 'lane' && warnsThisTurn(state, fight, fighter)
      ? warned.reach
      : charge?.skill.distance;
  if (length === undefined) {
    return null;
  }
  let found: { tile: Tile; cost: number; facing: Facing; gap: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    for (const foe of foes) {
      if (foe.tile.x !== tile.x && foe.tile.y !== tile.y) {
        continue;
      }
      const facing = facingToward(tile, foe.tile, fighter.facing);
      const placed = { ...fighter, tile, facing };
      const moved = {
        ...fight,
        fighters: fight.fighters.map((each) => (each.id === fighter.id ? placed : each)),
      };
      const lane = chargeLane(state, moved, map, placed, length);
      const gap = distance(tile, foe.tile);
      if (
        lane.struck?.id === foe.id &&
        (!found || cost < found.cost || (cost === found.cost && gap < found.gap))
      ) {
        found = { tile, cost, facing, gap };
      }
    }
  }
  return found
    ? {
        move: tileKey(found.tile) === tileKey(fighter.tile) ? null : found.tile,
        attack: null,
        actsFirst: false,
        facing: found.facing,
      }
    : null;
}

const SIDESTEP = 2;

export function flee(
  fighter: Fighter,
  reach: ReadonlyMap<string, number>,
  gapOf: GapOf,
): Plan | null {
  const here = gapOf(fighter.tile);
  let found: { tile: Tile; gap: number; cost: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    const gap = gapOf(tile);
    if (gap > here && (!found || gap > found.gap || (gap === found.gap && cost < found.cost))) {
      found = { tile, gap, cost };
    }
  }
  return found ? { move: found.tile, attack: null, actsFirst: false } : null;
}

const SLACK_FACTOR = 2;

const SLACK_EXTRA = 4;

export function fieldSlack(ready: readonly Ready[], budget: number): number {
  const leap = Math.max(
    0,
    ...ready.map(({ weaponry }) =>
      movesUser(weaponry.skill.effect) ? weaponry.skill.distance + weaponry.range : 0,
    ),
  );
  return (budget + leap) * SLACK_FACTOR + SLACK_EXTRA + SIDESTEP;
}

export function openness(walking: Walking, tile: Tile): number {
  return SIDES.filter(([dx, dy]) =>
    canStand(walking.seen, { x: tile.x + dx, y: tile.y + dy }, walking.size, walking.stride),
  ).length;
}

export function packBehind(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  gapOf: GapOf,
): boolean {
  const here = gapOf(fighter.tile);
  return (
    here !== Number.POSITIVE_INFINITY &&
    fight.fighters.some(
      (other) =>
        other.id !== fighter.id &&
        other.side === fighter.side &&
        !isDown(state, other) &&
        distance(other.tile, fighter.tile) < 2 &&
        gapOf(other.tile) > here,
    )
  );
}

export function makeWay(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  plan: Plan,
  walking: Walking,
  reach: ReadonlyMap<string, number>,
): Plan | null {
  const { gapOf } = walking;
  const here = gapOf(fighter.tile);
  const end = plan.move ?? fighter.tile;
  if (here === Number.POSITIVE_INFINITY || gapOf(end) < here) {
    return null;
  }
  if (!packBehind(state, fight, fighter, gapOf)) {
    return null;
  }
  const room = openness(walking, fighter.tile);
  let found: { tile: Tile; open: number; gap: number } | null = null;
  for (const { tile } of tilesOf(reach)) {
    const gap = gapOf(tile);
    if (tileKey(tile) === tileKey(fighter.tile) || gap > here + SIDESTEP) {
      continue;
    }
    const open = openness(walking, tile);
    if (open < room && (!found || open < found.open || (open === found.open && gap < found.gap))) {
      found = { tile, open, gap };
    }
  }
  return found ? { ...plan, move: found.tile } : null;
}

const STURDIER_BY = 3;

function sturdierBehind(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  gapOf: GapOf,
): Fighter | undefined {
  const here = gapOf(fighter.tile);
  const mine = fighterHealth(state, fighter).current;
  return fight.fighters.find(
    (mate) =>
      mate.id !== fighter.id &&
      mate.side === fighter.side &&
      !isDown(state, mate) &&
      distance(mate.tile, fighter.tile) <= 2 &&
      gapOf(mate.tile) > here &&
      fighterHealth(state, mate).current >= mine + STURDIER_BY,
  );
}

export function stayBehind(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  plan: Plan,
  foes: readonly Fighter[],
  reach: ReadonlyMap<string, number>,
): Plan | null {
  if (fighter.side !== 'party' || plan.attack !== null || plan.move === null || foes.length === 0) {
    return null;
  }
  const gapOf = (tile: Tile) => gapTo(tile, foes, fighterSize(fighter));
  if (!isBackline(state, fighter)) {
    return null;
  }
  const fronts = fight.fighters
    .filter(
      (mate) => mate.side === fighter.side && !isDown(state, mate) && !isBackline(state, mate),
    )
    .map((mate) => gapOf(mate.tile));
  if (fronts.length === 0) {
    return null;
  }
  const front = Math.min(...fronts);
  if (gapOf(plan.move) >= front) {
    return null;
  }
  let found: { tile: Tile; gap: number; cost: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    const gap = gapOf(tile);
    if (gap < front) {
      continue;
    }
    if (!found || gap < found.gap || (gap === found.gap && cost < found.cost)) {
      found = { tile, gap, cost };
    }
  }
  const tile = found?.tile ?? (reach.has(tileKey(fighter.tile)) ? fighter.tile : null);
  if (!tile) {
    return null;
  }
  return {
    move: tileKey(tile) === tileKey(fighter.tile) ? null : tile,
    attack: null,
    actsFirst: false,
  };
}

const HOLD_NEAR = 8;

const HOLD_ROUNDS = 8;

const NARROW_WIDTH = 2;

export function isNarrow(
  map: BattleMap,
  tile: Tile,
  size = 1,
  stride: Stride = 'walking',
): boolean {
  const open = (dx: number, dy: number) =>
    canStand(map, { x: tile.x + dx, y: tile.y + dy }, size, stride);
  const run = (dx: number, dy: number) => {
    let width = 1;
    for (const sign of [-1, 1]) {
      for (
        let step = 1;
        step <= NARROW_WIDTH && open(dx * step * sign, dy * step * sign);
        step += 1
      ) {
        width += 1;
      }
    }
    return width;
  };
  return run(1, 0) <= NARROW_WIDTH || run(0, 1) <= NARROW_WIDTH;
}

function comesToUs(state: GameState, foe: Fighter): boolean {
  const being = beingOfFighter(state, foe);
  return (
    being !== undefined &&
    characterStats(state, being).movement.value > 0 &&
    !mindOf(state, foe).keepDistance
  );
}

export function holdPass(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  plan: Plan,
  foes: readonly Fighter[],
  walking: Walking,
  reach: ReadonlyMap<string, number>,
): Plan | null {
  if (
    fighter.side !== 'party' ||
    plan.attack !== null ||
    plan.move === null ||
    fight.round > HOLD_ROUNDS ||
    foes.length === 0 ||
    isNarrow(walking.seen, fighter.tile, walking.size, walking.stride) ||
    !isNarrow(walking.seen, plan.move, walking.size, walking.stride)
  ) {
    return null;
  }
  const near = foes.filter((foe) => gapTo(fighter.tile, [foe]) <= HOLD_NEAR);
  if (near.length === 0 || !near.every((foe) => comesToUs(state, foe))) {
    return null;
  }
  const gapOf = (tile: Tile) => gapTo(tile, foes, fighterSize(fighter));
  let found: { tile: Tile; gap: number; cost: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    if (isNarrow(walking.seen, tile, walking.size, walking.stride)) {
      continue;
    }
    const gap = gapOf(tile);
    if (!found || gap < found.gap || (gap === found.gap && cost < found.cost)) {
      found = { tile, gap, cost };
    }
  }
  const tile = found?.tile ?? (reach.has(tileKey(fighter.tile)) ? fighter.tile : null);
  if (!tile) {
    return null;
  }
  return {
    move: tileKey(tile) === tileKey(fighter.tile) ? null : tile,
    attack: null,
    actsFirst: false,
  };
}

export function giveWay(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  plan: Plan,
  walking: Walking,
  reach: ReadonlyMap<string, number>,
): Plan | null {
  const { gapOf } = walking;
  const here = gapOf(fighter.tile);
  if (fighter.side !== 'party' || here > 1 || plan.move !== null) {
    return null;
  }
  const mate = sturdierBehind(state, fight, fighter, gapOf);
  if (!mate) {
    return null;
  }
  const behind = gapOf(mate.tile);
  let found: { tile: Tile; gap: number; cost: number } | null = null;
  for (const { tile, cost } of tilesOf(reach)) {
    const gap = gapOf(tile);
    if (gap <= here || gap === Number.POSITIVE_INFINITY) {
      continue;
    }
    const past = gap > behind;
    const better =
      !found || (past && found.gap <= behind) || (past === found.gap > behind && cost < found.cost);
    if (better) {
      found = { tile, gap, cost };
    }
  }
  return found ? { move: found.tile, attack: plan.attack, actsFirst: plan.attack !== null } : null;
}

export function besideTile(a: Tile, b: Tile): boolean {
  return chebyshev(a, b) <= 1;
}
