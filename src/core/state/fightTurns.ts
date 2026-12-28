import { characterStats } from '../character/stats.ts';
import { mindOf } from '../fight/behaviours.ts';
import { withBondsBroken } from '../fight/boss.ts';
import {
  beingOfFighter,
  currentFighter,
  type Fight,
  type Fighter,
  isDown,
  isHidden,
  isResting,
  seesAnyOf,
  WAITING_FOR_INITIATIVE,
  withLooked,
  withShown,
  withWoken,
} from '../fight/fight.ts';
import { withWarningPlaced } from '../fight/warnings.ts';
import type { Tile } from '../map/battleMap.ts';
import { inSight } from '../map/pathing.ts';
import { farDifficulty, foundBy, spotted, withFound } from '../map/secrets.ts';
import { keepsOrder, withRoundBegun } from './fightOpening.ts';
import { knowerOf, withFight, withFighter, withHealthChange } from './fightState.ts';
import { withTurnStart } from './fightWarnings.ts';
import type { GameState } from './gameState.ts';

function spot(state: GameState, fight: Fight, spots: Readonly<Record<string, number>>) {
  const fighter = currentFighter(fight);
  return fighter ? spotFrom(state, fight, fighter, fighter.tile, spots) : state;
}

export function spotFrom(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  from: Tile,
  spots: Readonly<Record<string, number>>,
): GameState {
  const map = state.maps[fight.map];
  const who = fighter && knowerOf(fighter);
  const being = fighter && beingOfFighter(state, fighter);
  if (!map || !who || !being || isDown(state, fighter)) {
    return state;
  }
  const perception = characterStats(state, being).perception.value;
  const exitsSpotted = map.exits.flatMap((exit) => {
    const face = spots[exit.id];
    return exit.hidden !== undefined &&
      face !== undefined &&
      !foundBy(map, exit.id, who) &&
      inSight(map, from, exit.tile) &&
      face + perception >= farDifficulty(exit.hidden, from, exit.tile)
      ? [exit.id]
      : [];
  });
  const found = [...spotted(map, who, from, perception, spots), ...exitsSpotted].reduce(
    (current, secret) => withFound(current, secret, who),
    map,
  );
  const seenFoes = new Set(
    fight.fighters
      .filter((each) => {
        const face = spots[each.id];
        return (
          isHidden(each) &&
          face !== undefined &&
          inSight(map, from, each.tile) &&
          face + perception >= farDifficulty(each.hidden ?? 0, from, each.tile)
        );
      })
      .map((each) => each.id),
  );
  const withMapFound =
    found === map ? state : { ...state, maps: { ...state.maps, [map.id]: found } };
  return seenFoes.size > 0 ? withFight(withMapFound, withShown(fight, seenFoes)) : withMapFound;
}

import { burning, FIRE_DAMAGE, withGroundExpired } from '../fight/ground.ts';
import { afterTurnOf } from '../fight/vanishing.ts';

function withFleeingCounted(state: GameState, fight: Fight): Fight {
  const ending = fight.order[fight.turn];
  const runner = fight.fighters.find((each) => each.id === ending);
  return runner && !isDown(state, runner) && mindOf(state, runner).fleeing
    ? withFighter(fight, { ...runner, fled: (runner.fled ?? 0) + 1 })
    : fight;
}

export function endTurn(
  given: GameState,
  before: Fight,
  spots: Readonly<Record<string, number>>,
): GameState {
  if (before.turn === WAITING_FOR_INITIATIVE) {
    return given;
  }
  const fight = withFleeingCounted(given, before);
  const state = fight === before ? given : withFight(given, fight);
  const ending = fight.order[fight.turn];
  const map = state.maps[fight.map];
  const scorching = fight.fighters.find(
    (each) =>
      each.id === ending && map !== undefined && !isDown(state, each) && burning(map, each.tile),
  );
  if (scorching) {
    const burnt = withHealthChange(state, fight, scorching.id, FIRE_DAMAGE);
    return endTurnAfterFire(withFight(burnt.state, burnt.fight), burnt.fight, spots);
  }
  return endTurnAfterFire(state, fight, spots);
}

function endTurnAfterFire(
  state: GameState,
  fight: Fight,
  spots: Readonly<Record<string, number>>,
): GameState {
  const ending = fight.order[fight.turn];
  const map = state.maps[fight.map];
  const calmed = fight.fighters.some((each) => each.id === ending && each.taunt)
    ? {
        ...fight,
        fighters: fight.fighters.map((each) => {
          if (each.id !== ending) {
            return each;
          }
          const { taunt: _, ...calm } = each;
          return calm;
        }),
      }
    : fight;
  const warned = withWarningPlaced(state, calmed, ending ?? '');
  const looked = spot(warned === fight ? state : withFight(state, warned), warned, spots);
  const woken = withLooked(looked, withWoken(looked, looked.fight ?? fight));
  const { fight: after, gone } = afterTurnOf(looked, woken, ending ?? '');
  for (let index = gone ? woken.turn : after.turn + 1; index < after.order.length; index += 1) {
    const fighter = after.fighters.find((each) => each.id === after.order[index]);
    if (fighter && !isDown(looked, fighter)) {
      return withTurnStart(withFight(looked, { ...after, turn: index }));
    }
  }
  const cooled = map
    ? withGroundExpired(looked.maps[fight.map] ?? map, after.round + 1)
    : undefined;
  const aged =
    cooled && cooled !== looked.maps[fight.map]
      ? { ...looked, maps: { ...looked.maps, [fight.map]: cooled } }
      : looked;
  const next = withInterestLost(aged, {
    ...after,
    turn: WAITING_FOR_INITIATIVE,
    round: after.round + 1,
  });
  const timed = withRoundTime(aged, next);
  return keepsOrder(timed, next)
    ? withRoundBegun(timed, withBondsBroken(timed, next), next.order)
    : withFight(timed, next);
}

const ROUNDS_PER_MINUTE = 2;
const ROUNDS_UNSEEN = 3;

function withInterestLost(state: GameState, fight: Fight): Fight {
  const map = state.maps[fight.map];
  if (!map || fight.exploring || !fight.encounter) {
    return fight;
  }
  const party = fight.fighters.filter((each) => each.side === 'party' && !isDown(state, each));
  return {
    ...fight,
    fighters: fight.fighters.map((fighter) => {
      if (
        fighter.side !== 'foes' ||
        isDown(state, fighter) ||
        isResting(fighter) ||
        isHidden(fighter)
      ) {
        return fighter;
      }
      const { unseen: _, lastSeen: __, ...plain } = fighter;
      if (seesAnyOf(map, fighter, party)) {
        const { unseen: ___, ...watching } = fighter;
        return watching;
      }
      const unseen = (fighter.unseen ?? 0) + 1;
      return unseen >= ROUNDS_UNSEEN ? { ...plain, resting: true } : { ...fighter, unseen };
    }),
  };
}

function withRoundTime(state: GameState, fight: Fight): GameState {
  const played = fight.round - (fight.firstRound ?? 1);
  return fight.exploring || played % ROUNDS_PER_MINUTE !== 0
    ? state
    : { ...state, journey: { ...state.journey, time: state.journey.time + 1 } };
}
