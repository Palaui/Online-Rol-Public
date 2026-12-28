import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { type Fight, facingToward } from '../../../src/core/fight/fight.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const sword: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

const facingOf = (state: GameState, id: string) =>
  fightOf(state).fighters.find((each) => each.id === id)?.facing;

const started = () =>
  play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: 'Iniciativa' },
  );

describe('facing (Mechanics 5.15)', () => {
  it('starts with the party facing right and the foes facing left', () => {
    const state = started();
    expect(facingOf(state, 'fighter_1')).toBe('right');
    expect(facingOf(state, 'fighter_2')).toBe('left');
  });

  it('follows the way a fighter moves or strikes, the longer axis winning', () => {
    expect(facingToward({ x: 2, y: 2 }, { x: 3, y: 0 }, 'left')).toBe('up');
    expect(facingToward({ x: 2, y: 2 }, { x: 0, y: 1 }, 'up')).toBe('left');
    expect(facingToward({ x: 2, y: 2 }, { x: 3, y: 3 }, 'up')).toBe('right');
    expect(facingToward({ x: 2, y: 2 }, { x: 2, y: 2 }, 'down')).toBe('down');
    let state = play(started(), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 0, y: 2 },
      free: false,
    });
    expect(facingOf(state, 'fighter_1')).toBe('down');
    state = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 1, y: 2 },
      free: true,
    });
    expect(facingOf(state, 'fighter_2')).toBe('left');
    state = play(state, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: sword,
      target: { x: 1, y: 2 },
      face: 1,
      at: 2,
      reason: 'Atac',
    });
    expect(facingOf(state, 'fighter_1')).toBe('right');
  });

  it('turns for free on its own turn, and the master turns anyone', () => {
    const state = started();
    const turned = play(state, { type: 'turnFighter', fighter: 'fighter_1', facing: 'up' });
    expect(facingOf(turned, 'fighter_1')).toBe('up');
    const player = { ...state, profile: 'player' as const, selected: HERO };
    expect(
      facingOf(
        play(player, { type: 'turnFighter', fighter: 'fighter_1', facing: 'down' }),
        'fighter_1',
      ),
    ).toBe('down');
    expect(play(player, { type: 'turnFighter', fighter: 'fighter_2', facing: 'up' })).toBe(player);
  });

  it('is kept in saves, and fights saved before it face their sides', () => {
    const state = play(started(), { type: 'turnFighter', fighter: 'fighter_2', facing: 'down' });
    expect(restoreState(serializeState(state))?.fight?.fighters[1]?.facing).toBe('down');
    const old = {
      ...state,
      fight: {
        ...fightOf(state),
        fighters: fightOf(state).fighters.map(({ facing: _, ...rest }) => rest),
      },
    };
    const restored = restoreState(JSON.stringify({ version: 23, state: old }));
    expect(restored?.fight?.fighters.map((each) => each.facing)).toEqual(['right', 'left']);
  });
});
