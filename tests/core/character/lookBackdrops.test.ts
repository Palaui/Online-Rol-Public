import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  DEFAULT_LOOK,
  frameOf,
  lookFits,
  markColour,
  SPECIAL_ICONS,
  SPECIAL_STYLES,
} from '../../../src/core/character/look.ts';
import {
  BACKDROP_SHARE,
  backdropBase,
  backdropMarks,
  backdropMoves,
  PARCHMENT,
} from '../../../src/core/character/lookMarks.ts';
import { tokenShape } from '../../../src/core/character/lookShapes.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const backed = (background: string) => ({ ...DEFAULT_LOOK, background });

describe('portrait backgrounds, shapes and jewel frames (answer 592 A)', () => {
  it('fill the portrait with the background, parchment when there is none', () => {
    expect(backdropBase(DEFAULT_LOOK)).toBe(PARCHMENT);
    expect(backdropBase(backed('night'))).not.toBe(PARCHMENT);
  });

  it('keep every pattern mark inside the portrait, whatever its shape', () => {
    for (const icon of ['circle', ...SPECIAL_ICONS]) {
      const outline = tokenShape(icon);
      const inner = outline.map(([x, y]) => Math.hypot(x, y) * BACKDROP_SHARE);
      const reach = Math.max(...inner);
      for (const background of SPECIAL_STYLES.background) {
        for (const phase of [null, 0.3]) {
          for (const mark of backdropMarks({ ...backed(background), icon }, outline, phase)) {
            expect([icon, background, Math.hypot(mark.x, mark.y) <= reach]).toEqual([
              icon,
              background,
              true,
            ]);
          }
        }
      }
    }
    expect(backdropMarks(backed('dots'), tokenShape('circle'), null).length).toBeGreaterThan(8);
    expect(backdropMarks(backed('night'), tokenShape('circle'), null)).toEqual([]);
  });

  it('moves the backgrounds with an effect behind the character', () => {
    const circle = tokenShape('circle');
    expect(backdropMoves(backed('twinkle'))).toBe(true);
    expect(backdropMoves(backed('stars'))).toBe(false);
    expect(backdropMarks(backed('embers'), circle, 0.1)).not.toEqual(
      backdropMarks(backed('embers'), circle, 0.6),
    );
  });

  it('lets a frame take the colour of the ring around the portrait', () => {
    const look = { ...DEFAULT_LOOK, frame: 'filigree', colour: 'ruby' };
    const frame = frameOf(look);
    const ring = frame?.marks[0];
    expect(frame && ring && markColour(look, frame, ring)).toBe('#c8213f');
    const jewelled = { ...DEFAULT_LOOK, frame: 'jewelled' };
    const gems = frameOf(jewelled);
    const dot = gems?.marks[1];
    expect(gems && dot && markColour(jewelled, gems, dot)).toBe('#d9f3ff');
  });

  it('only wears a background the character owns, and saves it', () => {
    const base: GameState = { ...sampleCampaign(), profile: 'player', selected: SAMPLE_CHARACTER };
    const being = base.characters[SAMPLE_CHARACTER];
    if (!being) {
      throw new Error('no character');
    }
    const night = backed('night');
    expect(lookFits(base, being, night, being.name)).toBe(false);
    const owning = { ...being, owned: [...(being.owned ?? []), 'look_background_night'] };
    expect(lookFits(base, owning, night, being.name)).toBe(true);
    const worn = reduce(
      { ...base, characters: { ...base.characters, [being.id]: owning } },
      { type: 'setLook', character: being.id, name: being.name, look: night },
    );
    expect(worn.characters[being.id]?.look?.background).toBe('night');
    expect(restoreState(serializeState(worn))).toEqual(worn);
  });
});
