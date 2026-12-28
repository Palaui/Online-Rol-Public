import { describe, expect, it } from 'vitest';
import { isHidden, takesTurns } from '../../../src/core/fight/fight.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const lurking = (tile = { x: 5, y: 4 }) =>
  play(
    arena(),
    { type: 'placeFoe', map: 'field', tile, template: 'wolf', hidden: 12 },
    { type: 'startFight', map: 'field', characters: [HERO], monsters: [] },
    { type: 'rollInitiative', faces: { fighter_1: 5 }, at: 1, reason: '' },
  );

const foe = (state: GameState) => state.fight?.fighters.find((each) => each.side === 'foes');

describe('hidden foes (Mechanics 6.6)', () => {
  it('are placed hidden and wait out of the turn order', () => {
    const state = lurking();
    expect(state.maps.field?.foes[0]?.hidden).toBe(12);
    const hidden = foe(state);
    expect(hidden && isHidden(hidden)).toBe(true);
    expect(state.fight && hidden && takesTurns(state.fight, hidden)).toBe(false);
    expect(state.fight?.order).toEqual(['fighter_1']);
  });

  it('show up when a perception roll at the end of a turn beats them', () => {
    const missed = play(lurking(), { type: 'endTurn', spots: { fighter_2: 1 } });
    const unseen = foe(missed);
    expect(unseen && isHidden(unseen)).toBe(true);
    const seen = play(lurking(), { type: 'endTurn', spots: { fighter_2: 20 } });
    const shown = foe(seen);
    expect(shown && isHidden(shown)).toBe(false);
  });

  it('show up when someone of the party ends a move beside them', () => {
    const state = lurking({ x: 2, y: 1 });
    const start = state.fight?.fighters[0]?.tile;
    expect(start).toEqual({ x: 0, y: 0 });
    const moved = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 1, y: 0 },
      free: false,
    });
    const shown = foe(moved);
    expect(shown && isHidden(shown)).toBe(false);
  });

  it('come last in the numbering, so the names give nothing away', () => {
    const state = play(
      arena(),
      { type: 'placeFoe', map: 'field', tile: { x: 5, y: 4 }, template: 'wolf', hidden: 12 },
      { type: 'placeFoe', map: 'field', tile: { x: 5, y: 2 }, template: 'wolf' },
      { type: 'startFight', map: 'field', characters: [HERO], monsters: [] },
    );
    const wolves = state.fight?.fighters.filter((each) => each.side === 'foes') ?? [];
    expect(wolves.map((each) => [each.name.endsWith('1'), isHidden(each)])).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it('show up when the master reveals them', () => {
    const revealed = play(lurking(), { type: 'revealFoe', fighter: 'fighter_2' });
    const shown = foe(revealed);
    expect(shown && isHidden(shown)).toBe(false);
  });
});
