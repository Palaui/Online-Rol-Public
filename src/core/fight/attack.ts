import { type CharacterStats, characterStats } from '../character/stats.ts';
import { D20, hiddenShift } from '../dice/dice.ts';
import { type GemTrait, movesUser } from '../gems/gems.ts';
import { type BattleMap, canWalk, type Tile, terrainAt, tileKey } from '../map/battleMap.ts';
import type { Character, GameState } from '../state/gameState.ts';
import type { Weaponry } from './attackChoices.ts';
import {
  affected,
  aimedCharge,
  areaTiles,
  attackTargets,
  canAim,
  isThrowing,
  landingFree,
  mateOn,
  square,
  thrownTargets,
} from './attackReach.ts';
import { damageShare } from './boss.ts';
import {
  beingOfFighter,
  type Fight,
  type Fighter,
  facingStep,
  fighterHealth,
  fighterSize,
  fighterTiles,
  isHidden,
  isResting,
  nearestTile,
  takenTiles,
} from './fight.ts';

const MARK_DAMAGE = 1;
const PREY_DAMAGE = 3;
const STEADY_DAMAGE = 3;
const HOOKED_DAMAGE = 2;
const STEALTH_PRECISION = 4;
const STEALTH_DAMAGE = 3;

export interface Hit {
  readonly fighter: string;
  readonly hit: boolean;
  readonly damage: number;
  readonly healing: number;
  readonly to: Tile | null;
  readonly armourClass?: number;
  readonly power?: number;
  readonly resisted?: number;
}

export interface SkillOutcome {
  readonly reveals?: readonly Tile[];
  readonly throws?: Tile;
  readonly catches?: boolean;
  readonly rolled: boolean;
  readonly targets: readonly Fighter[];
  readonly hits: readonly Hit[];
  readonly userTo: Tile | null;
  readonly extraMovement: number;
  readonly spendsMovement: boolean;
  readonly stunsUser: boolean;
}

function unnoticed(fight: Fight, user: Fighter, target: Fighter): boolean {
  if (fight.exploring || isResting(target)) {
    return true;
  }
  const ahead = facingStep(target.facing);
  return (user.tile.x - target.tile.x) * ahead.x + (user.tile.y - target.tile.y) * ahead.y < 0;
}
const LAST_STAND_DAMAGE = 2;
const LAST_STAND_SHARE = 1 / 3;

function hasTrait(state: GameState, being: Character, trait: GemTrait): boolean {
  const gems = [
    ...being.passives,
    ...being.weapons.flatMap((weapon) => weapon?.gems ?? []),
  ].flatMap((piece) => (piece?.kind === 'gem' ? [state.gems[piece.gem]] : []));
  return gems.some((gem) => gem?.trait === trait);
}

function desperation(state: GameState, user: Fighter): number {
  const being = beingOfFighter(state, user);
  if (!being || !hasTrait(state, being, 'lastStand')) {
    return 0;
  }
  const health = fighterHealth(state, user);
  return health.current <= health.most * LAST_STAND_SHARE ? LAST_STAND_DAMAGE : 0;
}

export function precisionOf(state: GameState, user: Fighter, weaponry: Weaponry): number {
  const userBeing = beingOfFighter(state, user);
  return userBeing
    ? characterStats(state, userBeing).armourClassReduction.value +
        weaponry.armourClassReduction +
        (weaponry.bonus.armourClassReduction ?? 0)
    : 0;
}

interface RolledHit {
  readonly fighter: Fighter;
  readonly hit: boolean;
  readonly damage: number;
  readonly armourClass: number;
  readonly power: number;
  readonly resisted: number;
}

function rolledHits(
  state: GameState,
  fight: Fight,
  user: Fighter,
  targets: readonly Fighter[],
  weaponry: Weaponry,
  face: number,
): RolledHit[] {
  const userBeing = beingOfFighter(state, user);
  if (!userBeing) {
    return [];
  }
  const own = characterStats(state, userBeing);
  const reduction = precisionOf(state, user, weaponry);
  const desperate = desperation(state, user);
  const total = face + hiddenShift({ spec: D20, faces: [face] });
  const power = attackPower(own, weaponry);
  return targets.flatMap((target) => {
    const being = beingOfFighter(state, target);
    if (!being) {
      return [];
    }
    const theirs = characterStats(state, being);
    const sneaky = weaponry.traits?.includes('stealth') === true && unnoticed(fight, user, target);
    const hit = total >= theirs.armourClass.value - reduction - (sneaky ? STEALTH_PRECISION : 0);
    const boosted =
      power +
      (target.prey ? PREY_DAMAGE : target.marked ? MARK_DAMAGE : 0) +
      desperate +
      (sneaky ? STEALTH_DAMAGE : 0) +
      (weaponry.traits?.includes('steady') && user.moved === 0 ? STEADY_DAMAGE : 0) +
      (target.hookedBy === user.id ? HOOKED_DAMAGE : 0);
    const damage = hit
      ? Math.max(1, boosted - theirs.damageReduction.value) *
        damageShare(state, fight, target, weaponry.range)
      : 0;
    return [
      {
        fighter: target,
        hit,
        damage,
        armourClass: theirs.armourClass.value,
        power: boosted,
        resisted: theirs.damageReduction.value,
      },
    ];
  });
}

function slide(
  map: BattleMap,
  taken: Set<string>,
  user: Tile,
  target: Tile,
  steps: number,
  away: boolean,
): Tile {
  const stepX = Math.sign(target.x - user.x) * (away ? 1 : -1);
  const stepY = Math.sign(target.y - user.y) * (away ? 1 : -1);
  let tile = target;
  for (let step = 0; step < steps && (stepX !== 0 || stepY !== 0); step += 1) {
    const next = { x: tile.x + stepX, y: tile.y + stepY };
    const blocked =
      !canWalk(terrainAt(map, next)) || taken.has(tileKey(next)) || tileKey(next) === tileKey(user);
    if (blocked) {
      break;
    }
    tile = next;
  }
  return tile;
}

export function attackPower(own: CharacterStats, weaponry: Weaponry): number {
  const kind = weaponry.magic
    ? own.magicDamage.value
    : weaponry.ranged
      ? own.rangedDamage.value
      : own.meleeDamage.value;
  return weaponry.baseAttack + own.damage.value + kind + (weaponry.bonus.damage ?? 0);
}

export function skillAmount(weaponry: Weaponry): number {
  return Math.max(1, weaponry.baseAttack + (weaponry.bonus.damage ?? 0));
}

export function resolveSkill(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
  face: number,
): SkillOutcome | null {
  const { skill } = weaponry;
  const still = { extraMovement: 0, spendsMovement: false, stunsUser: false };
  if (skill.effect === 'charge') {
    const lane = aimedCharge(state, fight, map, user, target, weaponry);
    if (!lane) {
      return null;
    }
    const struck = lane.struck && affected(state, user, lane.struck, weaponry) ? lane.struck : null;
    const rolled = struck ? rolledHits(state, fight, user, [struck], weaponry, face) : [];
    return {
      rolled: struck !== null,
      targets: struck ? [struck] : [],
      hits: rolled.map(({ fighter, ...rest }) => ({
        ...rest,
        fighter: fighter.id,
        healing: 0,
        to: null,
      })),
      userTo: lane.path[lane.path.length - 1] ?? null,
      extraMovement: 0,
      spendsMovement: true,
      stunsUser: lane.wall,
    };
  }
  if (isThrowing(weaponry)) {
    return thrownOutcome(state, fight, map, user, target, weaponry, face);
  }
  if (movesUser(skill.effect)) {
    const free = landingFree(map, takenTiles(state, fight, user.id), user, target);
    if (!canAim(map, user.tile, target, weaponry) || !free) {
      return null;
    }
    const dash = skill.effect === 'dash';
    return {
      ...still,
      rolled: false,
      targets: [],
      hits: [],
      userTo: dash ? null : target,
      extraMovement: dash ? skill.distance : 0,
    };
  }
  if (skill.effect === 'flare') {
    const from = nearestTile(user, target);
    if (!canAim(map, from, target, weaponry)) {
      return null;
    }
    const reveals = areaTiles(map, from, target, weaponry);
    const keys = new Set(reveals.map(tileKey));
    const lit = fight.fighters.filter(
      (fighter) =>
        isHidden(fighter) && fighterTiles(fighter).some((tile) => keys.has(tileKey(tile))),
    );
    return {
      ...still,
      rolled: false,
      targets: lit,
      hits: lit.map((fighter) => ({
        fighter: fighter.id,
        hit: true,
        damage: 0,
        healing: 0,
        to: null,
      })),
      userTo: null,
      reveals,
    };
  }
  const targets = attackTargets(state, fight, map, user, target, weaponry);
  if (targets.length === 0) {
    return null;
  }
  const base = { ...still, targets, userTo: null };
  if (skill.effect === 'swap') {
    const [other] = targets;
    if (
      !other ||
      targets.length > 1 ||
      other.side !== user.side ||
      fighterSize(other) > 1 ||
      fighterSize(user) > 1
    ) {
      return null;
    }
    return {
      ...base,
      rolled: false,
      targets: [other],
      hits: [{ fighter: other.id, hit: true, damage: 0, healing: 0, to: user.tile }],
      userTo: other.tile,
    };
  }
  if (skill.effect === 'cloud') {
    return { ...base, rolled: false, hits: [] };
  }
  if (skill.effect === 'restore' || skill.effect === 'cleanse') {
    const hits = targets.map((fighter) => ({
      fighter: fighter.id,
      hit: true,
      damage: 0,
      healing: 0,
      to: null,
    }));
    return { ...base, rolled: false, hits };
  }
  if (skill.effect === 'heal' || skill.effect === 'revive') {
    const amount = skillAmount(weaponry);
    const hits = targets.map((fighter) => {
      const health = fighterHealth(state, fighter);
      return {
        fighter: fighter.id,
        hit: true,
        damage: 0,
        healing: Math.min(amount, health.most - health.current),
        to: null,
      };
    });
    return { ...base, rolled: false, hits };
  }
  const rolled = rolledHits(state, fight, user, targets, weaponry, face);
  if (skill.effect === 'mark' || skill.effect === 'taunt') {
    const hits = rolled.map(({ fighter, hit, armourClass }) => ({
      fighter: fighter.id,
      hit,
      damage: 0,
      healing: 0,
      to: null,
      armourClass,
    }));
    return { ...base, rolled: true, hits };
  }
  if (skill.effect === 'damage') {
    const hits = rolled.map(({ fighter, ...rest }) => ({
      ...rest,
      fighter: fighter.id,
      healing: 0,
      to: null,
    }));
    return { ...base, rolled: true, hits };
  }
  const taken = takenTiles(state, fight);
  const extra = weaponry.bonus.damage ?? 0;
  const hits = rolled.map(({ fighter, hit, resisted }) => {
    if (!hit) {
      return { fighter: fighter.id, hit, damage: 0, healing: 0, to: null };
    }
    const damage = extra > 0 ? Math.max(1, extra - resisted) : 0;
    if (fighterSize(fighter) > 1) {
      return { fighter: fighter.id, hit, damage, healing: 0, to: null };
    }
    taken.delete(tileKey(fighter.tile));
    const from = nearestTile(user, fighter.tile);
    const to = slide(map, taken, from, fighter.tile, skill.distance, skill.effect === 'push');
    taken.add(tileKey(to));
    return { fighter: fighter.id, hit, damage, healing: 0, to };
  });
  return { ...base, rolled: true, hits };
}

const WARP_SEARCH = 2;

function warpLanding(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  landed: Tile,
): Tile | null {
  const taken = takenTiles(state, fight, user.id);
  const spots = [landed, ...square(landed, 1, false), ...square(landed, WARP_SEARCH, false)];
  return spots.find((tile) => landingFree(map, taken, user, tile)) ?? null;
}

function thrownOutcome(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  user: Fighter,
  target: Tile,
  weaponry: Weaponry,
  face: number,
): SkillOutcome | null {
  const still = { extraMovement: 0, spendsMovement: false, stunsUser: false };
  const landed = user.thrown?.tile;
  const effect = weaponry.skill.effect;
  const blocked =
    effect === 'throw' &&
    (!canAim(map, user.tile, target, weaponry) || mateOn(state, fight, user, target, weaponry));
  if (effect === 'throw' ? blocked : !landed) {
    return null;
  }
  if (effect !== 'throw' && landed && tileKey(landed) !== tileKey(target)) {
    return null;
  }
  if (effect === 'warp') {
    const to = landed ? warpLanding(state, fight, map, user, landed) : null;
    return to
      ? { ...still, rolled: false, targets: [], hits: [], userTo: to, catches: true }
      : null;
  }
  const targets = thrownTargets(state, fight, map, user, target, weaponry);
  const rolled = rolledHits(state, fight, user, targets, weaponry, face);
  return {
    ...still,
    rolled: targets.length > 0,
    targets,
    hits: rolled.map(({ fighter, ...rest }) => ({
      ...rest,
      fighter: fighter.id,
      healing: 0,
      to: null,
    })),
    userTo: null,
    ...(effect === 'throw' ? { throws: target } : { catches: true }),
  };
}
