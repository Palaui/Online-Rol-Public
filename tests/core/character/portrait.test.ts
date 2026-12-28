import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { DEFAULT_LOOK, lookOf, portraitOf } from '../../../src/core/character/look.ts';
import {
  CREATURES,
  defaultFace,
  defaultFoeFace,
  isPortrait,
  type Portrait,
  startingFace,
} from '../../../src/core/character/portrait.ts';
import { portraitShapes } from '../../../src/core/character/portraitShapes.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

describe('portraits on tokens (ArtAndAudio 1.5)', () => {
  it('gives every character a steady face of their own until one is chosen', () => {
    expect(defaultFace('Nil')).toEqual(defaultFace('Nil'));
    expect(isPortrait(defaultFace('Nil'))).toBe(true);
    const faces = new Set(
      ['Nil', 'Greta', 'Pau', 'Laia', 'Biel'].map((name) => JSON.stringify(defaultFace(name))),
    );
    expect(faces.size).toBeGreaterThan(1);
    expect(portraitOf(DEFAULT_LOOK, 'Nil', false)).toEqual(startingFace('Nil'));
  });

  it('draws foes as the creature their name says, and people foes with their gear', () => {
    expect(defaultFoeFace('monster_alpha_wolf')).toEqual({ kind: 'creature', creature: 'wolf' });
    expect(defaultFoeFace('monster_stone_spider')).toEqual({
      kind: 'creature',
      creature: 'spider',
    });
    const bandit = defaultFoeFace('monster_bandit');
    expect(bandit.kind === 'person' && bandit.headwear).toBe('bandana');
    for (const creature of CREATURES) {
      expect(portraitShapes({ kind: 'creature', creature }).length).toBeGreaterThan(2);
    }
  });

  it('keeps a chosen face, refuses a broken one, and saves it', () => {
    const state = sampleCampaign();
    const face: Portrait = { ...startingFace('x'), hair: 'ponytail', headwear: 'hood' };
    const look = { ...lookOf(state.characters[SAMPLE_CHARACTER]), portrait: face };
    const styled = reduce(state, {
      type: 'setLook',
      character: SAMPLE_CHARACTER,
      name: 'Nil',
      look,
    });
    expect(styled.characters[SAMPLE_CHARACTER]?.look?.portrait).toEqual(face);
    const broken = { ...look, portrait: { ...face, hair: 'dreadlocks' } } as unknown as typeof look;
    expect(
      reduce(state, { type: 'setLook', character: SAMPLE_CHARACTER, name: 'Nil', look: broken }),
    ).toBe(state);
    const restored = restoreState(serializeState(styled));
    expect(
      restored && 'characters' in restored
        ? restored.characters[SAMPLE_CHARACTER]?.look?.portrait
        : null,
    ).toEqual(face);
  });
});
