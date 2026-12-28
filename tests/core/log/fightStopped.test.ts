import { describe, expect, it } from 'vitest';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

describe('the master stopping a fight (four-player playtest)', () => {
  it('is not logged as a victory while foes still stand', () => {
    const fighting = play(
      arena(),
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
    );
    const stopped = play(fighting, { type: 'endFight', pieces: [], rolls: [] });
    const kinds = stopped.log.slice(fighting.log.length).map((entry) => entry.kind);
    expect(kinds).toContain('fight_stopped');
    expect(kinds).not.toContain('won');
  });
});
