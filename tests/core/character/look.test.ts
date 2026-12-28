import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  type CharacterLook,
  cleanInitials,
  DEFAULT_LOOK,
  EFFECTS,
  FREE_ICONS,
  frameOf,
  initialsOf,
  LOOK_KINDS,
  lookOf,
  shineOf,
  specialStyles,
  styleExists,
  stylesFor,
} from '../../../src/core/character/look.ts';
import { effectMarks } from '../../../src/core/character/lookMarks.ts';
import { tokenShape } from '../../../src/core/character/lookShapes.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const SHIELD: CharacterLook = {
  icon: 'shield',
  initials: 'AX',
  colour: 'blue',
  frame: '',
  effect: '',
};
const restyle = (state: GameState, look: CharacterLook, name = 'Nil') =>
  reduce(state, { type: 'setLook', character: SAMPLE_CHARACTER, name, look });

describe('a character’s look (Screens 2.6)', () => {
  it('starts as the gold circle with no letters', () => {
    const aina = sampleCampaign().characters[SAMPLE_CHARACTER];
    expect(lookOf(aina)).toEqual(DEFAULT_LOOK);
    expect(initialsOf(lookOf(aina))).toBe('');
  });

  it('lets the player pick a free icon, a plain colour, up to two letters and a new name', () => {
    const state = restyle({ ...sampleCampaign(), profile: 'player' }, SHIELD, ' Aineta ');
    const aina = state.characters[SAMPLE_CHARACTER];
    expect(aina?.look).toEqual(SHIELD);
    expect(aina?.name).toBe('Aineta');
    expect(restoreState(serializeState(state))?.characters[SAMPLE_CHARACTER]?.look).toEqual(SHIELD);
  });

  it('refuses what is not free, too many letters, no name, or someone else’s character', () => {
    const state = sampleCampaign();
    expect(restyle(state, { ...SHIELD, icon: 'dragon' })).toBe(state);
    expect(restyle(state, { ...SHIELD, colour: 'fire' })).toBe(state);
    expect(restyle(state, { ...SHIELD, initials: 'ABC' })).toBe(state);
    expect(restyle(state, SHIELD, '  ')).toBe(state);
    const other = { ...state, profile: 'player' as const, selected: 'character_lluc' };
    expect(restyle(other, SHIELD)).toBe(other);
  });

  it('draws every free icon as a closed outline around the token', () => {
    for (const icon of FREE_ICONS) {
      const points = tokenShape(icon);
      expect(points.length).toBeGreaterThanOrEqual(5);
      expect(points.every(([x, y]) => Math.abs(x) <= 1.2 && Math.abs(y) <= 1.2)).toBe(true);
    }
  });

  it('unlocks special icons, shining colours and frames only for whoever owns them', () => {
    const state = sampleCampaign();
    const crowned: CharacterLook = {
      icon: 'crown',
      initials: '',
      colour: 'goldLeaf',
      frame: 'flames',
      effect: '',
    };
    expect(restyle(state, crowned)).toBe(state);
    const aina = state.characters[SAMPLE_CHARACTER];
    if (!aina) {
      throw new Error('missing Nil');
    }
    const owning = {
      ...state,
      characters: {
        ...state.characters,
        [SAMPLE_CHARACTER]: {
          ...aina,
          owned: ['look_crown', 'look_gold_leaf', 'look_frame_flames'],
        },
      },
    };
    expect(stylesFor(owning, owning.characters[SAMPLE_CHARACTER], 'frame')).toEqual(['', 'flames']);
    expect(restyle(owning, crowned).characters[SAMPLE_CHARACTER]?.look).toEqual(crowned);
    expect(shineOf(crowned)).not.toBeNull();
    expect(frameOf(crowned)?.marks.length).toBeGreaterThan(0);
  });

  it('gives every sample look a style that exists, and a reward from a real monster, place or arena challenge', () => {
    const state = sampleCampaign();
    for (const look of Object.values(state.looks)) {
      expect([look.id, styleExists(look.kind, look.style)]).toEqual([look.id, true]);
      if (look.reward) {
        const id = look.reward.id;
        const known =
          look.reward.kind === 'monster'
            ? state.monsters[id]
            : look.reward.kind === 'place'
              ? state.places[id]
              : Object.values(state.maps)
                  .flatMap((map) => map.people)
                  .flatMap((person) => person.challenges ?? [])
                  .find((challenge) => challenge.id === id);
        expect([look.id, known !== undefined]).toEqual([look.id, true]);
      }
    }
  });

  it('animates every effect around the token, and nothing without one', () => {
    for (const effect of EFFECTS) {
      const marks = [0, 0.5].map((phase) => effectMarks(effect, phase));
      expect(marks[0]?.length).toBeGreaterThan(0);
      expect(marks[0]).not.toEqual(marks[1]);
    }
    expect(effectMarks('', 0)).toEqual([]);
  });

  it('keeps cleaned initials at two letters even when capitals are longer', () => {
    expect(cleanInitials('ßa')).toBe('SS');
    expect(cleanInitials(cleanInitials('ßa'))).toBe('SS');
    expect(cleanInitials(' ab ')).toBe('AB');
  });

  it('lists every special style the drawing knows, and only those', () => {
    for (const kind of LOOK_KINDS) {
      for (const style of specialStyles(kind)) {
        expect([kind, style, styleExists(kind, style)]).toEqual([kind, style, true]);
      }
    }
    expect(styleExists('icon', 'dragon')).toBe(false);
  });
});
