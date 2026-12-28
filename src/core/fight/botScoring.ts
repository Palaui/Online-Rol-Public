import { characterStats } from '../character/stats.ts';
import { CHECK_FACES, D20, hiddenShift } from '../dice/dice.ts';
import { movesUser, type SkillEffect } from '../gems/gems.ts';
import { type BattleMap, type Tile, tileKey } from '../map/battleMap.ts';
import { distance } from '../map/pathing.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { attackPower, skillAmount } from './attack.ts';
import { type Weaponry, weaponryOf } from './attackChoices.ts';
import { aimedTargets, chargeLane, targetsLayout } from './attackReach.ts';
import { FAR_REACH, type Mind, PLAIN_MIND } from './behaviours.ts';
import { bossRulesOf, damageShare } from './boss.ts';
import { type Candidate, gapTo, REACH_SLACK, type Ready, reachOf } from './botShared.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  facingToward,
  fighterHealth,
  fighterSize,
  isDown,
} from './fight.ts';

const REVIVE_WORTH = 5;

const MARK_WORTH = 1;

const FLARE_WORTH = 3;

const TAUNT_WORTH = 2;

const SWAP_WORTH = 4;

const RECALL_WORTH = 1;

const DIRE_SHARE = 0.4;

const SHIFTED_FACES = CHECK_FACES.map((face) => face + hiddenShift({ spec: D20, faces: [face] }));

const knownChances = new Map<number, number>();

export function hitChance(threshold: number): number {
  const known = knownChances.get(threshold);
  if (known !== undefined) {
    return known;
  }
  const chance = SHIFTED_FACES.filter((face) => face >= threshold).length / SHIFTED_FACES.length;
  knownChances.set(threshold, chance);
  return chance;
}

const SUMMONER_WEIGHT = 2;

function calls(state: GameState, target: Fighter): boolean {
  return target.side === 'foes' && bossRulesOf(state, target)?.summon !== undefined;
}

export function expectedDamage(
  state: GameState,
  user: Fighter,
  being: Character,
  targets: readonly Fighter[],
  weaponry: Weaponry,
  focus = false,
  fight?: Fight,
): number {
  const own = characterStats(state, being);
  const reduction =
    own.armourClassReduction.value +
    weaponry.armourClassReduction +
    (weaponry.bonus.armourClassReduction ?? 0);
  const power = attackPower(own, weaponry);
  return targets.reduce((sum, target) => {
    const theirBeing = beingOfFighter(state, target);
    if (!theirBeing) {
      return sum;
    }
    const theirs = characterStats(state, theirBeing);
    const chance = hitChance(theirs.armourClass.value - reduction);
    const share = fight ? damageShare(state, fight, target, weaponry.range) : 1;
    const blow = Math.max(1, power - theirs.damageReduction.value) * share;
    const harm = chance * blow * (calls(state, target) ? SUMMONER_WEIGHT : 1);
    if (target.side === user.side) {
      return sum - chance * blow;
    }
    if (!focus) {
      return sum + harm;
    }
    const health = fighterHealth(state, target);
    const worn = health.most > 0 ? 1 - health.current / health.most : 0;
    const felled = blow >= health.current ? chance * KILL_BONUS : 0;
    return sum + harm * (1 + FOCUS_WEIGHT * worn) + felled;
  }, 0);
}

function landChance(
  state: GameState,
  being: Character,
  target: Fighter,
  weaponry: Weaponry,
): number {
  const theirBeing = beingOfFighter(state, target);
  if (!theirBeing) {
    return 0;
  }
  const own = characterStats(state, being);
  const reduction =
    own.armourClassReduction.value +
    weaponry.armourClassReduction +
    (weaponry.bonus.armourClassReduction ?? 0);
  return hitChance(characterStats(state, theirBeing).armourClass.value - reduction);
}

function healthShare(state: GameState, fighter: Fighter): number {
  const health = fighterHealth(state, fighter);
  return health.most > 0 ? health.current / health.most : 1;
}

function besideFoe(fight: Fight, fighter: Fighter): boolean {
  return fight.fighters.some(
    (other) => other.side !== fighter.side && distance(other.tile, fighter.tile) <= 1,
  );
}

function oddWorth(
  state: GameState,
  user: Fighter,
  being: Character,
  targets: readonly Fighter[],
  weaponry: Weaponry,
  fight?: Fight,
): number {
  const mates = fight
    ? fight.fighters.filter((each) => each.side === user.side && !isDown(state, each)).length
    : 1;
  switch (weaponry.skill.effect) {
    case 'mark':
      return targets
        .filter((target) => target.side !== user.side && !target.marked)
        .reduce(
          (sum, target) => sum + landChance(state, being, target, weaponry) * MARK_WORTH * mates,
          0,
        );
    case 'flare':
      return (
        targets.filter((target) => target.side !== user.side && target.hidden !== undefined)
          .length * FLARE_WORTH
      );
    case 'taunt':
      return fight
        ? targets
            .filter(
              (target) =>
                target.side !== user.side &&
                fight.fighters.some(
                  (mate) =>
                    mate.side === user.side &&
                    mate.id !== user.id &&
                    distance(mate.tile, target.tile) <= 1 &&
                    healthShare(state, mate) < healthShare(state, user),
                ),
            )
            .reduce(
              (sum, target) => sum + landChance(state, being, target, weaponry) * TAUNT_WORTH,
              0,
            )
        : 0;
    case 'swap':
      return fight
        ? targets.filter(
            (target) =>
              target.side === user.side &&
              target.id !== user.id &&
              besideFoe(fight, target) &&
              !besideFoe(fight, user) &&
              healthShare(state, target) < DIRE_SHARE &&
              healthShare(state, user) > healthShare(state, target),
          ).length * SWAP_WORTH
        : 0;
    default:
      return 0;
  }
}

function sturdiestMate(state: GameState, fight: Fight, user: Fighter): string | undefined {
  return fight.fighters
    .filter((each) => each.side === user.side && each.id !== user.id && !isDown(state, each))
    .sort((a, b) => fighterHealth(state, b).most - fighterHealth(state, a).most)[0]?.id;
}

export function worth(
  state: GameState,
  user: Fighter,
  being: Character,
  targets: readonly Fighter[],
  weaponry: Weaponry,
  mind: Mind = PLAIN_MIND,
  fight?: Fight,
): number {
  const amount = skillAmount(weaponry);
  switch (weaponry.skill.effect) {
    case 'damage':
    case 'charge':
    case 'throw':
      return expectedDamage(state, user, being, targets, weaponry, mind.focusWeak, fight);
    case 'recall':
      return (
        expectedDamage(state, user, being, targets, weaponry, mind.focusWeak, fight) + RECALL_WORTH
      );
    case 'heal': {
      const tank = fight && sturdiestMate(state, fight, user);
      return targets.reduce((sum, target) => {
        const health = fighterHealth(state, target);
        const healed = Math.min(amount, health.most - health.current);
        const need = health.most > 0 ? 1 - health.current / health.most : 0;
        const weight =
          (mind.mendAllies ? MEND_WEIGHT : 1) *
          (target.id === user.id ? SELF_MEND : 1) *
          (target.id === tank ? TANK_MEND : 1) *
          (1 + NEED_WEIGHT * need);
        return sum + (target.side === user.side ? healed * weight : -healed);
      }, 0);
    }
    case 'pull':
      return mind.pushPull
        ? targets.filter(
            (target) => target.side !== user.side && distance(user.tile, target.tile) >= 2,
          ).length * PULL_WORTH
        : 0;
    case 'push':
      return mind.pushPull && (mind.keepDistance || mind.fleeing)
        ? targets.filter(
            (target) => target.side !== user.side && distance(user.tile, target.tile) < 2,
          ).length * PUSH_WORTH
        : 0;
    case 'revive':
      return targets.reduce(
        (sum, target) => sum + (target.side === user.side ? amount + REVIVE_WORTH : -amount),
        0,
      );
    default:
      return oddWorth(state, user, being, targets, weaponry, fight);
  }
}

const FAR_AIMED: readonly SkillEffect[] = ['throw', 'recall', 'warp', 'cloud'];

const WHEREVER_WORTH: readonly SkillEffect[] = [
  'damage',
  'charge',
  'throw',
  'recall',
  'heal',
  'revive',
];

function outOfReach(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  weaponry: Weaponry,
): boolean {
  if (FAR_AIMED.includes(weaponry.skill.effect)) {
    return false;
  }
  const { touched } = targetsLayout(state, fight, map, user, weaponry);
  return (
    touched.length === 0 ||
    gapTo(user.tile, touched, fighterSize(user)) > reachOf(weaponry) + REACH_SLACK
  );
}

export function bestAttackFrom(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  being: Character,
  tile: Tile,
  cost: number,
  ready: readonly Ready[],
  mind: Mind = PLAIN_MIND,
  foes: readonly Fighter[] = [],
  taunter?: string,
  known: Map<string, number> = new Map(),
): Candidate | null {
  const placed = { ...fighter, tile };
  let best: Candidate | null = null;
  for (const { choice, weaponry } of ready) {
    const charging = weaponry.skill.effect === 'charge';
    if (movesUser(weaponry.skill.effect) || (charging && tileKey(tile) !== tileKey(fighter.tile))) {
      continue;
    }
    if (outOfReach(state, fight, map, placed, weaponry)) {
      continue;
    }
    const kite =
      mind.keepDistance && weaponry.range >= FAR_REACH && foes.length > 0
        ? KITE_WEIGHT * Math.min(gapTo(tile, foes, fighterSize(fighter)), weaponry.range)
        : 0;
    for (const { tile: target, targets } of aimedTargets(state, fight, map, placed, weaponry)) {
      const key = WHEREVER_WORTH.includes(weaponry.skill.effect)
        ? `${weaponry.key}|${targets.map((each) => each.id).join(',')}`
        : null;
      const remembered = key === null ? undefined : known.get(key);
      const base = remembered ?? worth(state, placed, being, targets, weaponry, mind, fight);
      if (key !== null && remembered === undefined) {
        known.set(key, base);
      }
      const drawn = taunter && targets.some((each) => each.id === taunter) ? TAUNT_PULL : 0;
      const score = base > 0 ? base + kite + drawn : base;
      if (score <= 0) {
        continue;
      }
      if (!best || score > best.score || (score === best.score && cost < best.cost)) {
        best = { tile, cost, attack: { choice, target }, score };
      }
    }
  }
  return best;
}

export function landingOf(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  being: Character,
  candidate: Candidate,
): Tile {
  const weaponry = weaponryOf(state, being, candidate.attack.choice);
  if (weaponry?.skill.effect !== 'charge') {
    return candidate.tile;
  }
  const facing = facingToward(candidate.tile, candidate.attack.target, fighter.facing);
  const placed = { ...fighter, tile: candidate.tile, facing };
  return (
    chargeLane(state, fight, map, placed, weaponry.skill.distance).path.at(-1) ?? candidate.tile
  );
}

const TAUNT_PULL = 100;

const FOCUS_WEIGHT = 0.5;

const KILL_BONUS = 2;

const MEND_WEIGHT = 1.5;

const SELF_MEND = 0.9;

const NEED_WEIGHT = 1;

const TANK_MEND = 1.2;

const PULL_WORTH = 2;

const PUSH_WORTH = 2;

const KITE_WEIGHT = 0.2;
