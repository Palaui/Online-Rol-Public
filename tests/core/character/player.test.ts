import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { characterOfPlayer, cleanLogin } from '../../../src/core/character/player.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('the player of a character (Platforms 3)', () => {
  it('ties one login to one character, set by the master', () => {
    const [first, second] = Object.keys(master().characters);
    const state = play(
      master(),
      { type: 'setPlayer', character: first ?? '', player: 'nil' },
      { type: 'setPlayer', character: second ?? '', player: 'nil' },
    );
    expect(characterOfPlayer(state, 'nil')?.id).toBe(second);
    expect(state.characters[first ?? '']?.player).toBeUndefined();
    const freed = play(state, { type: 'setPlayer', character: second ?? '', player: null });
    expect(characterOfPlayer(freed, 'nil')).toBeUndefined();
    expect(restoreState(serializeState(state))).toEqual(state);
  });

  it('refuses players and bad logins', () => {
    const [first] = Object.keys(master().characters);
    const asPlayer = { ...master(), profile: 'player' as const };
    expect(play(asPlayer, { type: 'setPlayer', character: first ?? '', player: 'nil' })).toBe(
      asPlayer,
    );
    const state = master();
    expect(play(state, { type: 'setPlayer', character: first ?? '', player: 'Nil Smith' })).toBe(
      state,
    );
    expect(cleanLogin(' Nil ')).toBe('nil');
  });
});
