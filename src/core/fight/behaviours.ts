import type { Behaviour } from '../families/behaviourKinds.ts';
import type { GameState } from '../state/gameState.ts';
import { attackChoicesOf, weaponryOf } from './attackChoices.ts';
import { beingOfFighter, type Fighter, fighterHealth } from './fight.ts';

export const FAR_REACH = 3;
const FLEE_SHARE = 0.3;
export const FLEE_TURNS = 2;

export interface Mind {
  readonly focusWeak: boolean;
  readonly keepDistance: boolean;
  readonly pushPull: boolean;
  readonly mendAllies: boolean;
  readonly fleeing: boolean;
}

export const PLAIN_MIND: Mind = {
  focusWeak: false,
  keepDistance: false,
  pushPull: false,
  mendAllies: false,
  fleeing: false,
};

export function armedBehaviours(state: GameState, fighter: Fighter): Behaviour[] {
  const being = beingOfFighter(state, fighter);
  if (!being) {
    return [];
  }
  const effects = attackChoicesOf(state, being).flatMap((choice) => {
    const weaponry = weaponryOf(state, being, choice);
    return weaponry ? [{ effect: weaponry.skill.effect, range: weaponry.range }] : [];
  });
  return [
    'focusWeak',
    ...(effects.some(({ range }) => range >= FAR_REACH) ? (['keepDistance'] as const) : []),
    ...(effects.some(({ effect }) => effect === 'push' || effect === 'pull')
      ? (['pushPull'] as const)
      : []),
    ...(effects.some(({ effect }) => effect === 'heal' || effect === 'revive')
      ? (['mendAllies'] as const)
      : []),
  ];
}

function behavioursOf(state: GameState, fighter: Fighter): readonly Behaviour[] {
  if (fighter.source.kind !== 'monster') {
    return armedBehaviours(state, fighter);
  }
  const monster = state.monsters[fighter.source.template];
  const family = monster?.family ? state.monsterFamilies[monster.family] : undefined;
  return family?.behaviours ?? armedBehaviours(state, fighter);
}

export function mindOf(state: GameState, fighter: Fighter): Mind {
  const chosen = new Set(behavioursOf(state, fighter));
  const health = fighterHealth(state, fighter);
  return {
    focusWeak: chosen.has('focusWeak'),
    keepDistance: chosen.has('keepDistance'),
    pushPull: chosen.has('pushPull'),
    mendAllies: chosen.has('mendAllies'),
    fleeing:
      chosen.has('fleeHurt') &&
      health.most > 0 &&
      health.current <= health.most * FLEE_SHARE &&
      (fighter.fled ?? 0) < FLEE_TURNS,
  };
}
