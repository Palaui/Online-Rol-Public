import { describe, expect, it } from 'vitest';
import type { Action } from '../../../src/core/state/actions.ts';
import { stepBlock } from '../../../src/core/state/fightMoves.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function duel(): GameState {
  return play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 2, y: 2 }, free: true },
  );
}

describe('why a step in a fight does nothing (four-player playtest)', () => {
  it('names the foe in the way, a root, or no movement left', () => {
    const state = duel();
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    expect(stepBlock(state, fight, 'fighter_1', { x: 2, y: 2 })).toBe('taken');
    expect(stepBlock(state, fight, 'fighter_1', { x: 1, y: 1 })).toBeNull();
    const rooted = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_1' ? { ...each, rootedRound: fight.round } : each,
      ),
    };
    expect(stepBlock(state, rooted, 'fighter_1', { x: 1, y: 1 })).toBe('rooted');
    const spent = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === 'fighter_1' ? { ...each, moved: 99 } : each,
      ),
    };
    expect(stepBlock(state, spent, 'fighter_1', { x: 1, y: 1 })).toBe('spent');
  });
});
