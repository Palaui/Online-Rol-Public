import { withWounds } from '../character/health.ts';
import { templatesOf, withPhase } from '../fight/boss.ts';
import { awake, type Fight, type Fighter, fighterHealth, isDown } from '../fight/fight.ts';
import { FORM_ARRIVED } from '../fight/summons.ts';
import { WARNED_STRUCK } from '../fight/warnings.ts';
import type { GameState } from './gameState.ts';

const DIE_FACES = 20;

export function withFight(state: GameState, fight: Fight): GameState {
  return { ...state, fight };
}

export function withFighter(fight: Fight, fighter: Fighter): Fight {
  return {
    ...fight,
    fighters: fight.fighters.map((each) => (each.id === fighter.id ? fighter : each)),
  };
}

export function isFace(face: unknown): face is number {
  return Number.isInteger(face) && Number(face) >= 1 && Number(face) <= DIE_FACES;
}

function withNewForm(fighter: Fighter): Fighter {
  const { [WARNED_STRUCK]: _, ...cooldowns } = fighter.cooldowns;
  return { ...fighter, cooldowns: { ...cooldowns, [FORM_ARRIVED]: 1 } };
}

export function withHealthChange(state: GameState, fight: Fight, id: string, wounds: number) {
  const target = fight.fighters.find((each) => each.id === id);
  if (!target || wounds === 0) {
    return { state, fight };
  }
  if (target.source.kind === 'character') {
    const character = state.characters[target.source.id];
    return character
      ? {
          state: {
            ...state,
            characters: {
              ...state.characters,
              [character.id]: withWounds(state, character, wounds),
            },
          },
          fight,
        }
      : { state, fight };
  }
  const wasDown = isDown(state, target);
  const most = fighterHealth(state, target).most;
  const phased = withPhase(state, {
    ...awake(target),
    wounds: Math.max(0, Math.min(most, target.wounds + wounds)),
  });
  const changed = phased.source === target.source ? phased : withNewForm(phased);
  let nextFight = withFighter(fight, changed);
  if (!wasDown && isDown(state, changed) && !changed.summoner) {
    nextFight = { ...nextFight, defeated: [...nextFight.defeated, ...templatesOf(changed)] };
  }
  if (wasDown && !isDown(state, changed) && !changed.summoner) {
    for (const template of templatesOf(changed)) {
      const index = nextFight.defeated.indexOf(template);
      nextFight = { ...nextFight, defeated: nextFight.defeated.filter((_, at) => at !== index) };
    }
  }
  return { state, fight: nextFight };
}

export function knowerOf(fighter: Fighter): string | null {
  return fighter.source.kind === 'character' ? fighter.source.id : null;
}
