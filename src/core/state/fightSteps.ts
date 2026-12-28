import {
  currentFighter,
  type Fight,
  type Fighter,
  fighterSize,
  isDown,
  takenTiles,
} from '../fight/fight.ts';
import { footprint, tileKey } from '../map/battleMap.ts';
import { withFight, withFighter } from './fightState.ts';
import type { GameState } from './gameState.ts';

export function withoutTrail(fighter: Fighter): Fighter {
  const { trail: _, ...rest } = fighter;
  return rest;
}

export function withoutTrails(fight: Fight): Fight {
  return fight.fighters.some((fighter) => fighter.trail !== undefined)
    ? { ...fight, fighters: fight.fighters.map(withoutTrail) }
    : fight;
}

export function canUndoStep(fight: Fight, id: string): boolean {
  const fighter = fight.fighters.find((each) => each.id === id);
  return !fight.exploring && currentFighter(fight)?.id === id && (fighter?.trail?.length ?? 0) > 0;
}

export function undoStep(state: GameState, fight: Fight, id: string): GameState {
  const fighter = fight.fighters.find((each) => each.id === id);
  const last = fighter?.trail?.at(-1);
  if (!fighter || !last || !canUndoStep(fight, id) || isDown(state, fighter)) {
    return state;
  }
  const taken = takenTiles(state, fight, fighter.id);
  if (footprint(last.tile, fighterSize(fighter)).some((each) => taken.has(tileKey(each)))) {
    return state;
  }
  const trail = fighter.trail?.slice(0, -1) ?? [];
  const back: Fighter = {
    ...withoutTrail(fighter),
    tile: last.tile,
    facing: last.facing,
    moved: last.moved,
    ...(trail.length > 0 ? { trail } : {}),
  };
  return withFight(state, withFighter(fight, back));
}
