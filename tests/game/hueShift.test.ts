import { describe, expect, it } from 'vitest';
import { type DecorPiece, isDecorPiece, withHue } from '../../src/core/map/decor.ts';
import { mapFromText } from '../../src/core/map/mapText.ts';
import { isGameState } from '../../src/core/save/saveChecks.ts';
import { hueRotated } from '../../src/game/map/hueShift.ts';
import { arena } from '../core/fight/arena.ts';

const pixel = (red: number, green: number, blue: number) =>
  new Uint8ClampedArray([red, green, blue, 200]);

const piece: DecorPiece = {
  id: 'decor_1',
  piece: 'nature-bush-1',
  centreX: 1,
  centreY: 1,
  angle: 0,
  scale: 1,
  flip: false,
  layer: 'object',
};

describe('decor in unnatural colours (Mechanics 6.2)', () => {
  it('turns a piece round the colour wheel, keeping greys and transparency', () => {
    const [red, green, blue, alpha] = hueRotated(pixel(60, 160, 60), 120);
    expect(blue).toBeGreaterThan(red ?? 0);
    expect(blue).toBeGreaterThan(green ?? 0);
    expect(alpha).toBe(200);
    expect([...hueRotated(pixel(90, 90, 90), 210)].slice(0, 3)).toEqual([90, 90, 90]);
    expect([...hueRotated(pixel(60, 160, 60), 0)]).toEqual([60, 160, 60, 200]);
  });

  it('keeps the hue in steps of 30°, with none for the natural colours', () => {
    expect(withHue(piece, 150)).toEqual({ ...piece, hue: 150 });
    expect(withHue({ ...piece, hue: 150 }, 0)).toEqual(piece);
    expect(withHue(piece, -30)).toEqual({ ...piece, hue: 330 });
    expect(isDecorPiece({ ...piece, hue: 150 })).toBe(true);
    expect(isDecorPiece({ ...piece, hue: 45 })).toBe(false);
    expect(isDecorPiece({ ...piece, hue: 360 })).toBe(false);
  });
});

describe('the vein grass floor (Mechanics 6.2)', () => {
  it('is kept in saves like any other floor', () => {
    const state = arena();
    const meadow = mapFromText('meadow', { name: 'meadow', rows: ['..', '..'] });
    const grown = { ...meadow, floors: 'vvg.' };
    expect(isGameState({ ...state, maps: { ...state.maps, meadow: grown } })).toBe(true);
    expect(
      isGameState({ ...state, maps: { ...state.maps, meadow: { ...meadow, floors: 'vvq.' } } }),
    ).toBe(false);
  });
});
