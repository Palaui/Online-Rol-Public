import { characterStats } from '../character/stats.ts';
import { D20, type Roll, withRoll } from '../dice/dice.ts';
import { choiceAllowed, mends, startsAFight } from '../fight/armed.ts';
import { precisionOf, resolveSkill } from '../fight/attack.ts';
import { type AttackChoice, readyAt, roundsToWait, weaponryOf } from '../fight/attackChoices.ts';
import { struckTiles } from '../fight/attackReach.ts';
import {
  beingOfFighter,
  currentFighter,
  type Fight,
  type Fighter,
  facingToward,
  isDown,
  isHidden,
  isResting,
  isStunned,
  type Thrown,
  WAITING_FOR_INITIATIVE,
  withEncounter,
  withShown,
} from '../fight/fight.ts';
import { GROUND_ROUNDS, withGround } from '../fight/ground.ts';
import { partySees } from '../fight/partySight.ts';
import { usesKey, usesLeft, withUseSpent } from '../fight/uses.ts';
import type { GemTrait } from '../gems/gems.ts';
import { type GroundKind, tileKey } from '../map/battleMap.ts';
import { sameRoom } from '../map/rooms.ts';
import { EVERYONE, withFound } from '../map/secrets.ts';
import { fireTakes } from '../world/weather.ts';
import { isFace, withFight, withFighter, withHealthChange } from './fightState.ts';
import type { FightAction } from './fights.ts';
import type { Character, GameState } from './gameState.ts';
import { drop, droppable } from './hanging.ts';
import { mayRoam } from './roam.ts';
import { shootable, springTrap } from './traps.ts';

const LEAST_DRAIN = 1;

export function drinks(state: GameState, being: Character, choice: AttackChoice): number {
  const weapon = choice.kind === 'weapon' ? being.weapons[choice.weapon] : null;
  return Math.max(
    0,
    ...(weapon?.gems ?? []).map((piece) => {
      const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
      return gem?.trait === 'drain' ? Math.max(LEAST_DRAIN, gem.rarity) : 0;
    }),
  );
}

function withoutConsumed(state: GameState, user: Fighter, choice: AttackChoice): GameState {
  const being = user.source.kind === 'character' ? state.characters[user.source.id] : undefined;
  if (choice.kind !== 'bank' || !being) {
    return state;
  }
  const bank = being.bank.map((piece, slot) => (slot === choice.slot ? null : piece));
  return { ...state, characters: { ...state.characters, [being.id]: { ...being, bank } } };
}

function withThrown(fight: Fight, id: string, thrown: Thrown | null): Fight {
  const fighter = fight.fighters.find((each) => each.id === id);
  if (!fighter) {
    return fight;
  }
  const { thrown: _, ...held } = fighter;
  return withFighter(fight, thrown ? { ...held, thrown } : held);
}

const NEVER_STUNNED = -1;

function cleansed(fighter: Fighter): Fighter {
  const {
    rootedRound: _rooted,
    chilledRound: _chilled,
    hookedBy: _hooked,
    marked: _marked,
    prey: _prey,
    taunt: _taunt,
    ...clear
  } = fighter;
  return { ...clear, stunnedRound: NEVER_STUNNED };
}

const GROUND_TRAITS: readonly (readonly [GemTrait, GroundKind])[] = [
  ['quake', 'rubble'],
  ['burn', 'fire'],
  ['frost', 'ice'],
  ['smoke', 'smoke'],
];

function changedFighter(fight: Fight, id: string, edit: (fighter: Fighter) => Fighter): Fight {
  const fighter = fight.fighters.find((each) => each.id === id);
  return fighter ? withFighter(fight, edit(fighter)) : fight;
}

const RIPOSTE_REACH = 1;

function riposte(state: GameState, defender: Fighter, attacker: Fighter): number {
  const being = beingOfFighter(state, defender);
  const target = beingOfFighter(state, attacker);
  if (!being || !target || isDown(state, defender) || defender.side === attacker.side) {
    return 0;
  }
  const near = Math.max(
    Math.abs(defender.tile.x - attacker.tile.x),
    Math.abs(defender.tile.y - attacker.tile.y),
  );
  const blade = being.weapons.find(
    (piece) =>
      piece?.kind === 'weapon' &&
      piece.gems.some((gem) => gem && state.gems[gem.gem]?.trait === 'riposte'),
  );
  const weapon = blade ? state.weapons[blade.weapon] : undefined;
  if (!weapon || near > RIPOSTE_REACH) {
    return 0;
  }
  const own = characterStats(state, being);
  const power = weapon.baseAttack + own.damage.value + own.meleeDamage.value;
  return Math.max(1, power - characterStats(state, target).damageReduction.value);
}

function withUsesRenewed(state: GameState, fighter: Fighter): GameState {
  const { [usesKey(fighter)]: _, ...others } = state.spentUses;
  return { ...state, spentUses: others };
}

export function attack(
  state: GameState,
  fight: Fight,
  action: Extract<FightAction, { type: 'attack' }>,
) {
  const user = fight.fighters.find((each) => each.id === action.fighter);
  const map = state.maps[fight.map];
  const being = user && beingOfFighter(state, user);
  const weaponry = being && weaponryOf(state, being, action.choice);
  const ambush = fight.exploring && !!weaponry && startsAFight(weaponry);
  const roams = ambush || (fight.exploring && !!weaponry && mends(weaponry));
  if (
    !user ||
    !map ||
    !weaponry ||
    user.acted ||
    !choiceAllowed(fight, user, action.choice, weaponry) ||
    (ambush && user.side !== 'party') ||
    isStunned(fight, user) ||
    (roams ? !mayRoam(state, fight, user.id) : currentFighter(fight)?.id !== user.id) ||
    !isFace(action.face) ||
    roundsToWait(fight, user, weaponry) > 0 ||
    usesLeft(state, user, weaponry) === 0
  ) {
    return state;
  }
  const trap = shootable(state, fight, map, user, action.target, weaponry.range);
  if (trap) {
    const aiming = withFighter(fight, {
      ...user,
      acted: !fight.exploring,
      facing: facingToward(user.tile, action.target, user.facing),
      cooldowns: { ...user.cooldowns, [weaponry.key]: readyAt(fight, weaponry) },
    });
    const sprung = springTrap(withUseSpent(state, user, weaponry), aiming, trap.id, null);
    return withFight(sprung.state, sprung.fight);
  }
  const hanging = ambush ? null : droppable(state, fight, map, user, action.target, weaponry.range);
  if (hanging) {
    const acting = withFighter(fight, {
      ...user,
      acted: true,
      facing: facingToward(user.tile, action.target, user.facing),
      cooldowns: { ...user.cooldowns, [weaponry.key]: readyAt(fight, weaponry) },
    });
    const fallen = drop(withUseSpent(state, user, weaponry), acting, map, hanging);
    return withFight(fallen.state, fallen.fight);
  }
  const outcome = resolveSkill(state, fight, map, user, action.target, weaponry, action.face);
  const foeStruck = outcome?.targets.some(
    (target) => target.side !== user.side && !isHidden(target),
  );
  if (!outcome || (ambush && !foeStruck)) {
    return state;
  }
  let next: GameState = withUseSpent(withoutConsumed(state, user, action.choice), user, weaponry);
  const mending = roams && !ambush;
  let nextFight: Fight = withFighter(fight, {
    ...user,
    acted: !mending,
    tile: outcome.userTo ?? user.tile,
    facing: facingToward(user.tile, action.target, user.facing),
    moved: outcome.spendsMovement
      ? Math.max(user.moved, characterStats(state, being).movement.value)
      : user.moved - outcome.extraMovement,
    stunnedRound: outcome.stunsUser ? fight.round + 1 : user.stunnedRound,
    cooldowns: mending
      ? user.cooldowns
      : { ...user.cooldowns, [weaponry.key]: readyAt(fight, weaponry) },
  });
  if (weaponry.traits?.includes('reload') && action.choice.kind === 'weapon' && !fight.exploring) {
    const shooter = nextFight.fighters.find((each) => each.id === user.id);
    nextFight = shooter
      ? withFighter(nextFight, {
          ...shooter,
          reloading: { weapon: action.choice.weapon, round: fight.round + 1 },
        })
      : nextFight;
  }
  if (outcome.throws && action.choice.kind === 'weapon') {
    nextFight = withThrown(nextFight, user.id, {
      weapon: action.choice.weapon,
      tile: outcome.throws,
    });
  }
  if (outcome.catches) {
    nextFight = withThrown(nextFight, user.id, null);
  }
  for (const hit of outcome.hits) {
    const changed = withHealthChange(next, nextFight, hit.fighter, hit.damage - hit.healing);
    next = changed.state;
    nextFight = changed.fight;
    const moved = hit.to;
    const target = nextFight.fighters.find((each) => each.id === hit.fighter);
    if (moved && target) {
      nextFight = withFighter(nextFight, { ...target, tile: moved });
    }
    if (weaponry.skill.effect === 'restore' && target) {
      next = withUsesRenewed(next, target);
    }
    if (weaponry.skill.effect === 'cleanse' && target) {
      nextFight = changedFighter(nextFight, hit.fighter, cleansed);
    }
    const change = (edit: (fighter: Fighter) => Fighter) => {
      nextFight = changedFighter(nextFight, hit.fighter, edit);
    };
    if (hit.hit && target && weaponry.skill.effect === 'mark') {
      const hunting = weaponry.traits?.includes('hunt') === true;
      change((each) => ({ ...each, marked: true, ...(hunting ? { prey: true } : {}) }));
    }
    const pulling = weaponry.skill.effect === 'pull' && weaponry.traits?.includes('hook') === true;
    if (target && target.hookedBy === user.id && !pulling && outcome.rolled) {
      change(({ hookedBy: _, ...free }) => free);
    }
    if (hit.hit && target && pulling) {
      change((each) => ({ ...each, hookedBy: user.id }));
    }
    if (hit.hit && target && weaponry.traits?.includes('daze') && hit.damage > 0) {
      const later = fight.order.indexOf(target.id) > fight.turn;
      change((each) => ({ ...each, rootedRound: later ? fight.round : fight.round + 1 }));
    }
    if (hit.hit && target && weaponry.traits?.includes('frost') && hit.damage > 0) {
      const later = fight.order.indexOf(target.id) > fight.turn;
      change((each) => ({ ...each, chilledRound: later ? fight.round : fight.round + 1 }));
    }
    if (hit.hit && target && weaponry.skill.effect === 'taunt') {
      change((each) => ({ ...each, taunt: user.id }));
    }
  }
  const marks = GROUND_TRAITS.filter(
    ([trait, kind]) => weaponry.traits?.includes(trait) && (kind !== 'fire' || fireTakes(next)),
  );
  if (marks.length > 0 && !fight.exploring) {
    const tiles = struckTiles(map, user, action.target, weaponry);
    const marked = marks.reduce(
      (current, [, kind]) => withGround(current, tiles, kind, fight.round + GROUND_ROUNDS),
      next.maps[map.id] ?? map,
    );
    next = { ...next, maps: { ...next.maps, [map.id]: marked } };
  }
  if (outcome.reveals) {
    nextFight = withShown(nextFight, new Set(outcome.hits.map((hit) => hit.fighter)));
    const keys = new Set(outcome.reveals.map(tileKey));
    const lit = map.secrets.filter((secret) => keys.has(tileKey(secret.tile)));
    const shown = lit.reduce((current, secret) => withFound(current, secret.id, EVERYONE), map);
    next = shown === map ? next : { ...next, maps: { ...next.maps, [map.id]: shown } };
  }
  for (const hit of outcome.hits) {
    const defender = nextFight.fighters.find((each) => each.id === hit.fighter);
    const attacker = nextFight.fighters.find((each) => each.id === user.id);
    const answer =
      !hit.hit && defender && attacker && outcome.rolled ? riposte(next, defender, attacker) : 0;
    if (answer > 0 && attacker) {
      const changed = withHealthChange(next, nextFight, attacker.id, answer);
      next = changed.state;
      nextFight = changed.fight;
    }
  }
  const drinker = nextFight.fighters.find((each) => each.id === user.id);
  const drained = drinks(state, being, action.choice);
  if (
    drinker &&
    drained > 0 &&
    drinker.drankRound !== nextFight.round &&
    outcome.hits.some((hit) => hit.hit && hit.damage > 0)
  ) {
    const changed = withHealthChange(next, nextFight, user.id, -drained);
    next = changed.state;
    nextFight = withFighter(changed.fight, {
      ...(changed.fight.fighters.find((each) => each.id === user.id) ?? drinker),
      drankRound: nextFight.round,
    });
  }
  if (ambush) {
    const struck = new Set(outcome.hits.map((hit) => hit.fighter));
    const struckTiles = nextFight.fighters
      .filter((fighter) => struck.has(fighter.id))
      .map((fighter) => fighter.tile);
    const roused = (fighter: Fighter) =>
      struck.has(fighter.id) ||
      (fighter.side === 'foes' && struckTiles.some((tile) => sameRoom(map, tile, fighter.tile)));
    const met = withEncounter(next, nextFight).map((fighter) => {
      if (!isResting(fighter) || !roused(fighter)) {
        return fighter;
      }
      const { resting: _, ...awake } = fighter;
      return awake;
    });
    nextFight = {
      ...nextFight,
      exploring: false,
      encounter: true,
      firstRound: nextFight.round,
      order: [],
      turn: WAITING_FOR_INITIATIVE,
      surprise: [user.id],
      fighters: met.map((fighter) => ({ ...fighter, moved: 0, acted: false })),
    };
  }
  if (!outcome.rolled) {
    return { ...next, fight: nextFight };
  }
  const precision = precisionOf(state, user, weaponry);
  const [only, ...more] = outcome.hits;
  const roll: Roll = {
    who: user.name,
    at: action.at,
    reason: action.reason,
    spec: { ...D20, modifier: precision },
    faces: [action.face],
    parts: precision === 0 ? [] : [{ key: 'armourClassReduction', value: precision }],
    ...(partySees(state, fight, user) ? {} : { unseen: true }),
    ...(only?.armourClass !== undefined && more.length === 0
      ? {
          against: { key: 'armourClass' as const, value: only.armourClass },
          hit: only.hit,
        }
      : {}),
  };
  return { ...next, rolls: withRoll(next.rolls, roll), fight: nextFight };
}
