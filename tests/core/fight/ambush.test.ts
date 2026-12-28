import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import {
  type Fight,
  fighterHealth,
  WAITING_FOR_INITIATIVE,
} from '../../../src/core/fight/fight.ts';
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

function exploring(): GameState {
  return play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
      exploring: true,
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 10 }, at: 1, reason: '' },
  );
}

const strike = (target: { x: number; y: number }): Action => ({
  type: 'attack',
  fighter: 'fighter_1',
  choice: BASIC,
  target,
  face: 20,
  at: 2,
  reason: '',
});

describe('attacking from an exploration (Mechanics 5.16)', () => {
  it('lands the blow and starts the fight', () => {
    const before = exploring();
    const after = play(before, strike({ x: 3, y: 2 }));
    const fight = fightOf(after);
    expect(fight.exploring).toBe(false);
    expect(fight.turn).toBe(WAITING_FOR_INITIATIVE);
    expect(fight.surprise).toEqual(['fighter_1']);
    const wolf = (state: GameState) => fightOf(state).fighters[1];
    const health = (state: GameState) => {
      const fighter = wolf(state);
      return fighter ? fighterHealth(state, fighter).current : 0;
    };
    expect(health(after)).toBeLessThan(health(before));
  });

  it('lets the party go first in the first round, the attacker having already struck', () => {
    const started = play(exploring(), strike({ x: 3, y: 2 }), {
      type: 'rollInitiative',
      faces: { fighter_1: 1, fighter_2: 20 },
      at: 3,
      reason: '',
    });
    const fight = fightOf(started);
    expect(fight.order).toEqual(['fighter_1', 'fighter_2']);
    expect(fight.fighters[0]?.acted).toBe(true);
    expect(fight.surprise).toEqual([]);
    expect(fight.surpriseRound).toBe(fight.round);
  });

  it('needs a foe in reach: a blow at nothing keeps exploring', () => {
    const before = exploring();
    expect(play(before, strike({ x: 2, y: 3 }))).toBe(before);
  });
});

describe('exploring with no turns (answer 494 A)', () => {
  const unrolled = () =>
    play(
      arena(),
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
        exploring: true,
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
    );

  it('strikes first without rolling initiative', () => {
    const before = unrolled();
    expect(fightOf(before).turn).toBe(WAITING_FOR_INITIATIVE);
    const after = play(before, strike({ x: 3, y: 2 }));
    expect(fightOf(after).exploring).toBe(false);
    expect(fightOf(after).surprise).toEqual(['fighter_1']);
  });

  it('walks without a turn, as far as the party likes', () => {
    const walked = play(unrolled(), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 2, y: 1 },
      free: false,
    });
    expect(fightOf(walked).fighters[0]?.tile).toEqual({ x: 2, y: 1 });
  });

  it('wakes only the foes around, not every foe of the map (bug: the whole Font Negra joined)', () => {
    const base = arena();
    const halls = mapFromText('field', {
      name: 'Field',
      rows: ['......#......', '......#......', '......#......', '......#......', '......#......'],
    });
    if (typeof halls === 'string') {
      throw new Error(halls);
    }
    const state = play(
      { ...base, maps: { ...base.maps, field: halls } },
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 2 }],
        exploring: true,
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_3', to: { x: 10, y: 2 }, free: true },
    );
    const fight = fightOf(play(state, strike({ x: 3, y: 2 })));
    expect(fight.exploring).toBe(false);
    expect(fight.fighters.find((each) => each.id === 'fighter_2')?.resting).toBeUndefined();
    expect(fight.fighters.find((each) => each.id === 'fighter_3')?.resting).toBe(true);
  });
});
