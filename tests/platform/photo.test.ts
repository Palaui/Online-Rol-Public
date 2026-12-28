import { describe, expect, it } from 'vitest';
import { photoName } from '../../src/platform/photo.ts';

describe('photos of the map (Screens 1.4)', () => {
  it('are named after the moment they are taken, so they sort by time', () => {
    expect(photoName(new Date(2026, 9, 30, 7, 5, 9))).toBe('online-rol-2026-10-30-070509.png');
  });
});
