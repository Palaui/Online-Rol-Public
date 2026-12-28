import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { withUsesRestored } from '../../../src/core/fight/uses.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { withSkill } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const spin: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };

const started = (uses: number, restoredBy: 'short' | 'long') =>
  play(
    withSkill({ uses, restoredBy }),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: 'Iniciativa' },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 2 }, free: true },
  );

const strike = (state: GameState) =>
  play(state, {
    type: 'attack',
    fighter: 'fighter_1',
    choice: spin,
    target: { x: 1, y: 2 },
    face: 1,
    at: 2,
    reason: 'Atac',
  });

const anotherTurn = (state: GameState): GameState =>
  state.fight
    ? {
        ...state,
        fight: {
          ...state.fight,
          fighters: state.fight.fighters.map((each) => ({ ...each, acted: false })),
        },
      }
    : state;

describe('skill uses per rest (Mechanics 5.8)', () => {
  it('spends a use on every strike and stops once there are none left', () => {
    const once = strike(started(1, 'short'));
    expect(once.spentUses).toEqual({ [HERO]: { spin: 1 } });
    const again = anotherTurn(once);
    expect(strike(again)).toBe(again);
  });

  it('never limits a skill without uses', () => {
    const once = strike(started(0, 'short'));
    expect(once.spentUses).toEqual({});
    expect(strike(anotherTurn(once)).fight?.fighters[0]?.acted).toBe(true);
  });

  it('keeps what a character spent after the fight and through a save', () => {
    const once = strike(started(2, 'long'));
    const ended = play(once, { type: 'endFight', pieces: [], rolls: [] } as unknown as Action);
    expect(ended.spentUses).toEqual({ [HERO]: { spin: 1 } });
    expect(restoreState(serializeState(ended))?.spentUses).toEqual({ [HERO]: { spin: 1 } });
  });

  it('comes back with the rest it asks for, and a long rest brings back everything', () => {
    const state: GameState = {
      ...withSkill({ uses: 2, restoredBy: 'long' }),
      spentUses: { [HERO]: { spin: 2 } },
    };
    expect(withUsesRestored(state, 'short').spentUses).toEqual({ [HERO]: { spin: 2 } });
    expect(withUsesRestored(state, 'long').spentUses).toEqual({ [HERO]: {} });
  });
});
