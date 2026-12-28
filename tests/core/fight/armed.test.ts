import { describe, expect, it } from 'vitest';
import { armedChoice, wantedChoice } from '../../../src/core/fight/armed.ts';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, slot } from '../state/testCampaign.ts';
import { withSkill } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const BASIC: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };
const DASH: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

function armed(state: GameState, wanted: AttackChoice | null) {
  const fight = fightOf(state);
  const fighter = fight.fighters[0];
  const hero = state.characters[HERO];
  if (!fighter || !hero) {
    throw new Error('missing hero');
  }
  return armedChoice(state, fight, fighter, hero, wanted);
}

function dashing(exploring: boolean): GameState {
  return play(
    withSkill({ effect: 'dash', distance: 2 }),
    { type: 'touchSlot', slot: slot('bank', 1) },
    { type: 'touchSlot', slot: slot('weaponGems', 0, 1) },
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: exploring ? [] : [{ template: 'wolf', count: 1 }],
      exploring,
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );
}

describe('the weapon in hand (Screens 7.2)', () => {
  it('starts with a plain attack, never a skill that moves the user or a consumable', () => {
    expect(armed(dashing(false), null)).toEqual(BASIC);
  });

  it('keeps the skill the player chose while it is ready, for that fighter only', () => {
    expect(armed(dashing(false), DASH)).toEqual(DASH);
    const fighter = fightOf(dashing(false)).fighters[0];
    if (!fighter) {
      throw new Error('missing fighter');
    }
    expect(wantedChoice({ attackChoice: DASH, armedFor: fighter.id }, fighter)).toEqual(DASH);
    expect(wantedChoice({ attackChoice: DASH, armedFor: 'someone' }, fighter)).toBeNull();
  });

  it('holds an attack while exploring, never a skill that only moves, and nothing after acting', () => {
    expect(armed(dashing(true), BASIC)).toEqual(BASIC);
    expect(armed(dashing(true), DASH)).toEqual(BASIC);
    const state = dashing(false);
    const fight = fightOf(state);
    const acted = {
      ...state,
      fight: { ...fight, fighters: fight.fighters.map((each) => ({ ...each, acted: true })) },
    };
    expect(armed(acted, null)).toBeNull();
  });
});
