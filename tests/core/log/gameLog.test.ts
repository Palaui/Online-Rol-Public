import { describe, expect, it } from 'vitest';
import { LONGEST_LOG, withLog } from '../../../src/core/log/gameLog.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const fighting = () =>
  play(
    arena(),
    {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 0 }, free: true },
    { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
  );

describe('the game log (Screens 4.3)', () => {
  it('writes down the dice rolled, with their reason and total, for the session summary', () => {
    const state = play(arena(), {
      type: 'roll',
      roll: {
        who: 'Hero',
        at: 1,
        reason: 'Percepció',
        spec: { count: 2, sides: 6, modifier: 1 },
        faces: [3, 4],
      },
    });
    expect(state.log.at(-1)).toMatchObject({
      kind: 'rolled',
      params: { who: 'Hero', reason: 'Percepció', total: 8 },
    });
  });

  it('writes down the start of a fight and the initiative', () => {
    const kinds = fighting().log.map((entry) => entry.kind);
    expect(kinds).toEqual(['fight_start', 'initiative']);
    expect(fighting().log[1]?.params.order).toMatch(/^.+ \d+, .+ \d+$/);
  });

  it('writes down who attacks whom with what, the d20 against the CA, hit or miss, and the harm done (answer 870 A)', () => {
    const state = play(fighting(), {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: null },
      target: { x: 1, y: 0 },
      face: 20,
      at: 2,
      reason: '',
    });
    const last = state.log.slice(-2);
    expect(last.map((entry) => entry.kind)).toEqual(['attack_hit', 'hurt']);
    expect(last[0]?.params.face).toBe(20);
    expect(last[0]?.params.armour).toEqual(expect.any(Number));
    expect(last[0]?.params.target).toEqual(expect.any(String));
    const missed = play(fighting(), {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'weapon', weapon: 0, skill: null },
      target: { x: 1, y: 0 },
      face: 1,
      at: 2,
      reason: '',
    });
    expect(missed.log.at(-1)?.kind).toBe('attack_miss');
    expect(missed.rolls.at(-1)).toMatchObject({ hit: false });
  });

  it('leaves out the turn order of explorations', () => {
    const state = play(
      arena(),
      { type: 'startFight', map: 'field', characters: [HERO], monsters: [], exploring: true },
      { type: 'rollInitiative', faces: { fighter_1: 20 }, at: 1, reason: '' },
    );
    expect(state.log.map((entry) => entry.kind)).toEqual(['explore_start']);
  });

  it('keeps nothing for actions that change nothing, and only the latest lines', () => {
    const state = fighting();
    expect(play(state, { type: 'beginCombat' }).log).toBe(state.log);
    const lines = Array.from({ length: LONGEST_LOG + 5 }, () => ({
      kind: 'rest_short' as const,
      params: {},
    }));
    expect(withLog(state, lines).log).toHaveLength(LONGEST_LOG);
  });
});
