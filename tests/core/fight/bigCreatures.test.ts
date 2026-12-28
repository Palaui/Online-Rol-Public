import { describe, expect, it } from 'vitest';
import type { AttackChoice } from '../../../src/core/fight/attackChoices.ts';
import { fighterAt, takenTiles } from '../../../src/core/fight/fight.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { reachable } from '../../../src/core/map/pathing.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena, withSkill } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const SKILL: AttackChoice = { kind: 'weapon', weapon: 0, skill: 1 };

function big(state: GameState): GameState {
  const wolf = state.monsters.wolf;
  if (!wolf) {
    throw new Error('no wolf');
  }
  return { ...state, monsters: { ...state.monsters, wolf: { ...wolf, size: 2 } } };
}

const placed = (state: GameState) =>
  play(big(state), { type: 'placeFoe', map: 'field', tile: { x: 3, y: 2 }, template: 'wolf' });

const fighting = (state: GameState) =>
  play(
    placed(state),
    { type: 'startFight', map: 'field', characters: [HERO], monsters: [] },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );

describe('big creatures (Mechanics 6.3)', () => {
  it('are placed only where their whole square fits and nothing else stands', () => {
    const state = placed(arena());
    expect(state.maps.field?.foes).toHaveLength(1);
    const overlapping = play(state, {
      type: 'placeFoe',
      map: 'field',
      tile: { x: 4, y: 3 },
      template: 'wolf',
    });
    expect(overlapping).toBe(state);
    const outside = play(state, {
      type: 'placeFoe',
      map: 'field',
      tile: { x: 5, y: 0 },
      template: 'wolf',
    });
    expect(outside).toBe(state);
  });

  it('take up their whole square in a fight', () => {
    const state = fighting(arena());
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    expect(fight.fighters[1]?.size).toBe(2);
    expect([...takenTiles(state, fight, 'fighter_1')].sort()).toEqual(['3,2', '3,3', '4,2', '4,3']);
    expect(fighterAt(state, fight, { x: 4, y: 3 })?.id).toBe('fighter_2');
  });

  it('only move where their whole square passes', () => {
    const gap = mapFromText('gap', {
      name: 'Gap',
      rows: ['......', '#.####', '......', '......'],
    });
    expect(reachable(gap, { x: 0, y: 2 }, 6, new Set(), 'walking', 1).has('0,0')).toBe(true);
    expect(reachable(gap, { x: 0, y: 2 }, 6, new Set(), 'walking', 2).has('0,0')).toBe(false);
    expect(reachable(gap, { x: 0, y: 2 }, 6, new Set(), 'walking', 2).has('4,2')).toBe(true);
  });

  it('are hit on any of their tiles, but never pushed or pulled', () => {
    const state = play(fighting(withSkill({ effect: 'push', distance: 2 })), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 2, y: 3 },
      free: true,
    });
    const pushed = play(state, {
      type: 'attack',
      fighter: 'fighter_1',
      choice: SKILL,
      target: { x: 3, y: 3 },
      face: 20,
      at: 2,
      reason: '',
    });
    expect(pushed).not.toBe(state);
    expect(pushed.fight?.fighters[1]?.tile).toEqual({ x: 3, y: 2 });
  });
});
