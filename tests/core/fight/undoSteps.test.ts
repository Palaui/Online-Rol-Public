import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const BASIC: AttackChoice = { kind: 'weapon', weapon: 0, skill: null };

function fightOf(state: GameState): Fight {
  if (!state.fight) {
    throw new Error('no fight');
  }
  return state.fight;
}

const step = (x: number, y: number): Action => ({
  type: 'moveFighter',
  fighter: 'fighter_1',
  to: { x, y },
  free: false,
});
const undo: Action = { type: 'undoStep', fighter: 'fighter_1' };
const hero = (state: GameState) => fightOf(state).fighters[0];

function fighting(): GameState {
  return play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 4, y: 3 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );
}

describe('undoing steps in a combat (answer 495 A)', () => {
  it('takes steps back one by one and gives the movement back', () => {
    const start = fighting();
    const walked = play(start, step(3, 2), step(4, 2));
    expect(hero(walked)?.moved).toBe(2);
    const once = play(walked, undo);
    expect(hero(once)?.tile).toEqual({ x: 3, y: 2 });
    expect(hero(once)?.moved).toBe(1);
    const twice = play(once, undo);
    expect(hero(twice)?.tile).toEqual({ x: 2, y: 2 });
    expect(hero(twice)?.moved).toBe(0);
    expect(play(twice, undo)).toBe(twice);
  });

  it('never undoes a blow, and the blow closes the steps before it', () => {
    const struck = play(fighting(), step(3, 2), step(4, 2), {
      type: 'attack',
      fighter: 'fighter_1',
      choice: BASIC,
      target: { x: 4, y: 3 },
      face: 20,
      at: 2,
      reason: '',
    });
    expect(hero(struck)?.acted).toBe(true);
    expect(play(struck, undo)).toBe(struck);
    const after = play(struck, step(4, 1), undo);
    expect(hero(after)?.tile).toEqual({ x: 4, y: 2 });
    expect(play(after, undo)).toBe(after);
  });

  it('forgets the steps when the turn ends', () => {
    const walked = play(fighting(), step(3, 2), { type: 'endTurn' });
    expect(hero(walked)?.trail).toBeUndefined();
  });
});

describe('a step that shows something new', () => {
  it('cannot be taken back, like a step onto a plate that raises a gate', () => {
    const map = mapFromText('vault', {
      name: 'Vault',
      rows: ['#######', '#.....#', '#.....#', '#######', '#.....#'],
      secrets: [
        {
          kind: 'trap',
          trap: 'plate',
          hold: true,
          tile: { x: 2, y: 2 },
          difficulty: 1,
          links: [2],
        },
        { kind: 'door', tile: { x: 3, y: 3 }, difficulty: 30 },
      ],
    });
    if ('problem' in map) {
      throw new Error(String(map.problem));
    }
    const started = play(
      { ...arena(), maps: { vault: map } },
      {
        type: 'startFight',
        map: 'vault',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 5, y: 1 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    );
    const pressed = play(started, step(2, 2));
    expect(hero(pressed)?.tile).toEqual({ x: 2, y: 2 });
    expect(play(pressed, undo)).toBe(pressed);
  });
});
