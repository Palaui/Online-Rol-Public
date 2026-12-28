import { describe, expect, it } from 'vitest';
import { PLACE_KINDS } from '../../src/core/world/places.ts';
import { placeGlyph } from '../../src/game/world/placeGlyphs.ts';

describe('place drawings (ArtAndAudio 1.4c)', () => {
  it.each(PLACE_KINDS)('%s stands on the ground within its frame', (kind) => {
    const points = placeGlyph(kind).flatMap((shape) => shape.points);
    expect(points.length).toBeGreaterThan(8);
    expect(Math.max(...points.map((point) => point.y))).toBeCloseTo(0, 1);
    expect(points.every((point) => Math.abs(point.x) <= 0.85 && point.y >= -1.35)).toBe(true);
  });
});
