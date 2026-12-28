import { describe, expect, it } from 'vitest';
import { faceLock, faceOf, styleExists } from '../../../src/core/character/look.ts';
import { lookProblems } from '../../../src/core/character/lookEditing.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { HERO, testCampaign } from '../state/testCampaign.ts';

function withMohawk(owned: boolean): GameState {
  const base = testCampaign();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return {
    ...base,
    looks: {
      ...base.looks,
      mohawk: { id: 'mohawk', name: 'Cresta', kind: 'face', style: 'hair:mohawk', reward: null },
    },
    characters: { ...base.characters, [HERO]: { ...hero, owned: owned ? ['mohawk'] : [] } },
  };
}

describe('portrait parts as looks (Content 4)', () => {
  it('names a part and one of its options', () => {
    expect(faceOf('hair:mohawk')).toEqual({ part: 'hair', option: 'mohawk' });
    expect(styleExists('face', 'hair:mohawk')).toBe(true);
    expect(styleExists('face', 'hair:wings')).toBe(false);
    expect(faceOf('wings')).toBeNull();
  });

  it('locks a part that is a look until the character owns it, and leaves the rest free', () => {
    const locked = withMohawk(false);
    expect(faceLock(locked, locked.characters[HERO], 'hair', 'mohawk')?.name).toBe('Cresta');
    expect(faceLock(locked, locked.characters[HERO], 'hair', 'short')).toBeNull();
    const owned = withMohawk(true);
    expect(faceLock(owned, owned.characters[HERO], 'hair', 'mohawk')).toBeNull();
  });

  it('can be made in the look editor like any other look', () => {
    const state = withMohawk(false);
    const draft = { name: 'Corona', kind: 'face' as const, style: 'headwear:crown', reward: null };
    expect(lookProblems(state, draft)).toEqual([]);
    expect(lookProblems(state, { ...draft, style: 'headwear:halo' })).not.toEqual([]);
  });
});
