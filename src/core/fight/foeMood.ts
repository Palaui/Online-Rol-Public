import type { GameState } from '../state/gameState.ts';
import { FLEE_TURNS, mindOf } from './behaviours.ts';
import { type Fight, type Fighter, isDown, isHidden, isResting } from './fight.ts';

export type FoeMood = 'still' | 'fleeing' | 'attacking';

export const MOOD_ICONS: Readonly<Record<FoeMood, string>> = {
  still: '💤',
  fleeing: '🏃',
  attacking: '⚔️',
};

export function foeMood(state: GameState, fight: Fight, fighter: Fighter): FoeMood | null {
  if (fight.staged || fighter.side !== 'foes' || isHidden(fighter) || isDown(state, fighter)) {
    return null;
  }
  if (fight.exploring || isResting(fighter)) {
    return 'still';
  }
  return mindOf(state, fighter).fleeing ? 'fleeing' : 'attacking';
}

export function fleeTurnsLeft(fighter: Fighter): number {
  return Math.max(0, FLEE_TURNS - (fighter.fled ?? 0));
}
