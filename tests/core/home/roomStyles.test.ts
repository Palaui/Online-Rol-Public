import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  roomStyleOf,
  roomStylesUnlocked,
  wardrobeBeside,
} from '../../../src/core/home/bedrooms.ts';
import { mapAtHome } from '../../../src/core/home/homeDecor.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const UPPER = 'map_vein_home_upper';
const NIL = 'character_nil';
const LLUC = 'character_lluc';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function upstairs(who: string, owned: readonly string[] = []): GameState {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const being = base.characters[who];
  if (!being) {
    throw new Error('no character');
  }
  const exploring = play(
    { ...base, characters: { ...base.characters, [who]: { ...being, owned: [...owned] } } },
    { type: 'startFight', map: UPPER, characters: [who], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 15, y: 19 }, free: true },
  );
  return { ...exploring, profile: 'player', selected: who };
}

const restyle = (character: string, style: string): Action => ({
  type: 'setRoomStyle',
  character,
  style,
});

describe('room styles (answers 593 A, 597 A, 598 A)', () => {
  it('sets an unlocked style from the owner’s own wardrobe, at once and for free', () => {
    const locked = upstairs(NIL);
    expect(wardrobeBeside(locked, NIL)).toBe(1);
    expect(play(locked, restyle(NIL, 'forest'))).toBe(locked);
    const state = upstairs(NIL, ['look_room_forest']);
    expect(roomStylesUnlocked(state)).toEqual(['forest']);
    const done = play(state, restyle(NIL, 'forest'));
    expect(roomStyleOf(done, NIL)).toBe('forest');
    expect(isGameState(done)).toBe(true);
    expect(roomStyleOf(play(done, restyle(NIL, '')), NIL)).toBe('');
  });

  it('dresses the owner’s bedroom with the style’s furniture', () => {
    const done = play(upstairs(NIL, ['look_room_forest']), restyle(NIL, 'forest'));
    const before = done.maps[UPPER];
    const shown = before && mapAtHome(done, before);
    const bed = (map: typeof shown, bedroom: number) =>
      map?.decor?.find((piece) => piece.bed?.bedroom === bedroom && piece.bed.role === 'bed')
        ?.piece;
    expect(bed(shown, 1)).toBe('furniture-bed-pattern-7-g');
    expect(bed(shown, 2)).toBe(bed(before, 2));
  });

  it('a style one character has is there for everyone, but each changes only their own room', () => {
    const state = upstairs(LLUC, []);
    const shared = {
      ...state,
      characters: Object.fromEntries(
        Object.entries(state.characters).map(([id, each]) => [
          id,
          id === NIL ? { ...each, owned: ['look_room_library'] } : each,
        ]),
      ),
    };
    expect(roomStylesUnlocked(shared)).toEqual(['library']);
    expect(wardrobeBeside(shared, LLUC)).toBe(1);
    expect(play(shared, restyle(LLUC, 'library'))).toBe(shared);
    const master = { ...shared, profile: 'master' as const };
    expect(roomStyleOf(play(master, restyle(LLUC, 'library')), LLUC)).toBe('library');
  });
});
