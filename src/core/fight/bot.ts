import { strideOf } from '../character/stats.ts';
import { type BattleMap, LARGEST_SIDE, tileKey } from '../map/battleMap.ts';
import { distance, reachable } from '../map/pathing.ts';
import { knownTraps } from '../map/secrets.ts';
import type { GameState } from '../state/gameState.ts';
import { mindOf } from './behaviours.ts';
import { chargeDanger, exposedDanger, laneTrap, warnedDanger } from './botDanger.ts';
import { deviceTask, disarmTask } from './botDevices.ts';
import {
  approach,
  chargeAim,
  fieldSlack,
  flee,
  giveWay,
  holdPass,
  makeWay,
  openness,
  packBehind,
  stayBehind,
} from './botPositioning.ts';
import { bestAttackFrom, landingOf } from './botScoring.ts';
import {
  type Candidate,
  type Danger,
  type GapOf,
  gapTo,
  IDLE,
  type Plan,
  type PlannedTurn,
  REACH_SLACK,
  reachOf,
  readyChoices,
  SAFE,
  tilesOf,
  type Walking,
} from './botShared.ts';
import {
  beingOfFighter,
  currentFighter,
  type Facing,
  type Fight,
  type Fighter,
  facingToward,
  fighterSize,
  isDown,
  isRooted,
  isStunned,
  occupiedTiles,
} from './fight.ts';
import { type Goal, knowerOfFighter, knownFoes, mapFor, routeField } from './foeRoutes.ts';
import { movementLeft } from './stride.ts';

function facingAfter(fighter: Fighter, plan: Plan, foes: readonly Fighter[], goal: Goal): Facing {
  if (plan.facing) {
    return plan.facing;
  }
  const end = plan.move ?? fighter.tile;
  const nearest = [...foes].sort((a, b) => distance(end, a.tile) - distance(end, b.tile))[0];
  const toward = nearest?.tile ?? ('tile' in goal ? goal.tile : null);
  return toward ? facingToward(end, toward, fighter.facing) : fighter.facing;
}

export interface BotStyle {
  readonly plainOnly: boolean;
  readonly careless: boolean;
}

export const FULL_PLAY: BotStyle = { plainOnly: false, careless: false };

const DANGER_SPAN = LARGEST_SIDE * 3;

function remembered(danger: Danger): Danger {
  const known = new Map<number, number>();
  return (tile) => {
    const key = (tile.y + LARGEST_SIDE) * DANGER_SPAN + tile.x + LARGEST_SIDE;
    const seen = known.get(key);
    if (seen !== undefined) {
      return seen;
    }
    const value = danger(tile);
    known.set(key, value);
    return value;
  };
}

export function planTurn(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  style: BotStyle = FULL_PLAY,
): PlannedTurn {
  const fighter = currentFighter(fight);
  const being = fighter && beingOfFighter(state, fighter);
  if (!fighter || !being || isDown(state, fighter) || isStunned(fight, fighter)) {
    return IDLE;
  }
  const standing = fight.fighters.filter(
    (other) => other.side !== fighter.side && !isDown(state, other),
  );
  if (standing.length === 0) {
    return IDLE;
  }
  const taunter = fighter.taunt ? standing.find((each) => each.id === fighter.taunt) : undefined;
  const goal = taunter ? { targets: [taunter] } : knownFoes(fight, map, fighter, standing);
  const foes = 'targets' in goal ? goal.targets : [];
  const styled = fighter.side === 'party' ? style : FULL_PLAY;
  const ready = readyChoices(state, fight, fighter, being).filter(
    ({ weaponry }) => !styled.plainOnly || weaponry.gem === null,
  );
  const budget = isRooted(fight, fighter) ? 0 : movementLeft(state, fighter);
  const stride = strideOf(state, being);
  const size = fighterSize(fighter);
  const seen = mapFor(map, fighter);
  const avoided = new Set([
    ...occupiedTiles(state, fight, fighter.id),
    ...knownTraps(map, knowerOfFighter(fighter)),
  ]);
  const reach = reachable(seen, fighter.tile, budget, avoided, stride, size);
  const field = routeField(state, fight, map, fighter, goal, stride, fieldSlack(ready, budget));
  const gapOf: GapOf = field.at;
  const walking: Walking = { seen, avoided, stride, size, gapOf };
  const longestReach = Math.max(1, ...ready.map(({ weaponry }) => reachOf(weaponry)));
  const others = fight.fighters.filter((other) => other.id !== fighter.id);
  const warned = styled.careless
    ? SAFE
    : warnedDanger(map, fight, fighter, walking, chargeDanger(state, fight, map, fighter));
  const danger = styled.careless
    ? SAFE
    : remembered(
        laneTrap(state, fight, map, fighter, exposedDanger(state, fight, map, fighter, warned)),
      );
  const crowded = packBehind(state, fight, fighter, gapOf);
  const mind = mindOf(state, fighter);
  const fled = mind.fleeing ? flee(fighter, reach, gapOf) : null;
  if (fled) {
    return { ...fled, facing: facingAfter(fighter, fled, foes, goal) };
  }
  const tending = deviceTask(state, fight, fighter, reach, warned);
  if (tending) {
    const end = tending.move ?? fighter.tile;
    const blow =
      tending.device === undefined
        ? bestAttackFrom(state, fight, map, fighter, being, end, 0, ready, mind, foes, taunter?.id)
        : null;
    const tended = blow ? { ...tending, attack: blow.attack } : tending;
    return { ...tended, facing: facingAfter(fighter, tended, foes, goal) };
  }
  const clearing =
    gapOf(fighter.tile) === Number.POSITIVE_INFINITY ? disarmTask(map, fighter, reach) : null;
  if (clearing) {
    return { ...clearing, facing: facingAfter(fighter, clearing, foes, goal) };
  }
  const options = tilesOf(reach);
  const known = new Map<string, number>();
  const unavoidable = Math.min(...options.map(({ tile }) => danger(tile)));
  let best: Candidate | null = null;
  for (const { tile, cost } of options) {
    const near = others.some((other) => gapTo(tile, [other], size) <= longestReach + REACH_SLACK);
    const found =
      fighter.acted || !near
        ? null
        : bestAttackFrom(
            state,
            fight,
            map,
            fighter,
            being,
            tile,
            cost,
            ready,
            mind,
            foes,
            taunter?.id,
            known,
          );
    const landing = found ? landingOf(state, fight, map, fighter, being, found) : tile;
    const candidate = found && { ...found, score: found.score - (danger(landing) - unavoidable) };
    const nook = (option: Candidate) => (crowded ? openness(walking, option.tile) : 0);
    if (
      candidate &&
      candidate.score > 0 &&
      (!best ||
        candidate.score > best.score ||
        (candidate.score === best.score &&
          (nook(candidate) < nook(best) ||
            (nook(candidate) === nook(best) && candidate.cost < best.cost))))
    ) {
      best = candidate;
    }
  }
  const entries = [...reach];
  const dangers = options.map(({ tile }) => danger(tile));
  const within = (limit: number) =>
    new Map(entries.filter((_, index) => (dangers[index] ?? 0) <= limit));
  const safest = within(unavoidable);
  const plan: Plan = best
    ? {
        move: tileKey(best.tile) === tileKey(fighter.tile) ? null : best.tile,
        attack: best.attack,
        actsFirst: false,
      }
    : (chargeAim(state, fight, map, fighter, being, safest, foes) ??
      approach(state, fight, map, fighter, budget, ready, walking, danger, reach));
  const calmer = (than: Plan) => {
    const limit = danger(than.move ?? fighter.tile);
    return within(limit);
  };
  const waited = holdPass(state, fight, fighter, plan, foes, walking, calmer(plan)) ?? plan;
  const held = stayBehind(state, fight, fighter, waited, foes, calmer(waited)) ?? waited;
  const yielded = giveWay(state, fight, fighter, held, walking, calmer(held)) ?? held;
  const freed =
    yielded.attack || held !== plan
      ? yielded
      : (makeWay(state, fight, fighter, yielded, walking, calmer(yielded)) ?? yielded);
  return { ...freed, facing: facingAfter(fighter, freed, foes, goal) };
}

export { isNarrow } from './botPositioning.ts';
export { hitChance } from './botScoring.ts';
export type { PlannedTurn } from './botShared.ts';
export { isBackline } from './botShared.ts';
