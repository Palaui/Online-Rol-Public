import { describe, expect, it } from 'vitest';
import { currentFighter, fightResult } from '../../../src/core/fight/fight.ts';
import { foeInView, movementLeft } from '../../../src/core/fight/stride.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const exploring = () =>
  play(
    arena(),
    { type: 'placeFoe', map: 'field', tile: { x: 5, y: 4 }, template: 'wolf' },
    { type: 'startFight', map: 'field', characters: [HERO], monsters: [], exploring: true },
  );

describe('exploring a map (Mechanics 5.16)', () => {
  it('goes in turns of the party only, with the placed foes waiting', () => {
    const state = exploring();
    expect(state.fight?.exploring).toBe(true);
    expect(state.fight?.fighters.map((each) => each.side)).toEqual(['party', 'foes']);
    expect(play(state, { type: 'rollInitiative', faces: {}, at: 1, reason: '' })).toBe(state);
    const rolled = play(state, {
      type: 'rollInitiative',
      faces: { fighter_1: 5 },
      at: 1,
      reason: '',
    });
    expect(rolled.fight?.order).toEqual(['fighter_1']);
    expect(rolled.fight && fightResult(rolled, rolled.fight)).toBeNull();
  });

  it('only moves until the master begins the combat', () => {
    const rolled = play(exploring(), {
      type: 'rollInitiative',
      faces: { fighter_1: 5 },
      at: 1,
      reason: '',
    });
    const moved = play(rolled, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 1, y: 0 },
      free: false,
    });
    expect(moved.fight?.fighters[0]?.tile).toEqual({ x: 1, y: 0 });
    const attack: Action = {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: null },
      target: { x: 2, y: 0 },
      face: 20,
      at: 2,
      reason: '',
    };
    expect(play(moved, attack)).toBe(moved);
    const combat = play(moved, { type: 'beginCombat' });
    expect(combat.fight?.exploring).toBe(false);
    expect(combat.fight?.turn).toBe(-1);
    const both = play(combat, {
      type: 'rollInitiative',
      faces: { fighter_1: 5, fighter_2: 9 },
      at: 3,
      reason: '',
    });
    expect(both.fight && currentFighter(both.fight)?.id).toBe('fighter_2');
  });

  it('walks as far as in a combat while exploring with no foe in view', () => {
    const base = arena();
    const hall = mapFromText('hall', {
      name: 'Hall',
      rows: ['.'.repeat(20), '.'.repeat(20)],
    });
    const state = play(
      { ...base, maps: { ...base.maps, hall } },
      { type: 'placeFoe', map: 'hall', tile: { x: 19, y: 0 }, template: 'wolf' },
      { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
    );
    const hero = state.fight?.fighters[0];
    const combat = play(state, { type: 'beginCombat' });
    const fighting = combat.fight?.fighters[0];
    if (!state.fight || !combat.fight || !hero || !fighting) {
      throw new Error('no fight');
    }
    expect(foeInView(state, state.fight)).toBe(false);
    expect(movementLeft(state, hero)).toBe(movementLeft(combat, fighting));
  });

  it('walks as in a combat while a foe is in view', () => {
    const state = exploring();
    const hero = state.fight?.fighters[0];
    if (!state.fight || !hero) {
      throw new Error('no fight');
    }
    expect(foeInView(state, state.fight)).toBe(true);
    const combat = play(state, { type: 'beginCombat' });
    const fighting = combat.fight?.fighters[0];
    expect(combat.fight && fighting && movementLeft(combat, fighting)).toBe(
      movementLeft(state, hero),
    );
  });

  it('stops a long walk where the party first sees a foe', () => {
    const base = arena();
    const hall = mapFromText('hall', {
      name: 'Hall',
      rows: ['.'.repeat(16), '.'.repeat(16), '.'.repeat(16)],
    });
    const state = play(
      { ...base, maps: { ...base.maps, hall } },
      { type: 'placeFoe', map: 'hall', tile: { x: 9, y: 0 }, template: 'wolf' },
      { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 10 }, at: 1, reason: '' },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 4, y: 2 }, free: false },
    );
    expect(state.fight?.fighters[0]?.tile).toEqual({ x: 3, y: 2 });
    expect(state.fight && foeInView(state, state.fight)).toBe(true);
  });

  it('moves each one on their own where a fight can start (answer 335)', () => {
    const base = arena();
    const hall = mapFromText('hall', {
      name: 'Hall',
      rows: ['.'.repeat(20), '.'.repeat(20), '.'.repeat(20)],
    });
    const hero = base.characters[HERO];
    if (!hero) {
      throw new Error('no hero');
    }
    const second = 'friend';
    const start = play(
      {
        ...base,
        maps: { ...base.maps, hall },
        characters: { ...base.characters, [second]: { ...hero, id: second, name: 'Friend' } },
      },
      {
        type: 'startFight',
        map: 'hall',
        characters: [HERO, second],
        monsters: [],
        exploring: true,
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 1, y: 1 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 0, y: 1 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 10, fighter_2: 1 }, at: 1, reason: '' },
    );
    const walked = play(start, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 3, y: 1 },
      free: false,
    });
    expect(walked.fight?.fighters.map((each) => each.tile)).toEqual([
      { x: 3, y: 1 },
      { x: 0, y: 1 },
    ]);
  });
});
