import { describe, expect, it } from 'vitest';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { machineSteps } from '../../../src/core/online/machine.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function cave(): GameState {
  const base = arena();
  const map = {
    ...mapFromText('cave', {
      name: 'Cave',
      rows: ['.........#..........', '.........#..........', '....................'],
    }),
    style: 'cave' as const,
  };
  return play(
    { ...base, maps: { ...base.maps, cave: map } },
    {
      type: 'startFight',
      map: 'cave',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 0, y: 0 }, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: 19, y: 0 }, free: true },
  );
}

describe('foes out of sight move without a pause (answer 456 A)', () => {
  it('only pauses after the moves the party can see', () => {
    const state = cave();
    const unseen: Action = {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 17, y: 0 },
      free: true,
    };
    const seen: Action = {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 3, y: 2 },
      free: true,
    };
    const end: Action = { type: 'endTurn', spots: {} };
    expect(machineSteps([unseen, end], state)).toEqual([[unseen, end]]);
    expect(machineSteps([seen, end], state)).toEqual([[seen], [end]]);
  });
});
