import { describe, expect, it } from 'vitest';
import { CHORDS } from '../../src/platform/audio.ts';

const SEMITONE = 2 ** (1 / 12);

describe('music (Audio 2.1)', () => {
  it('never puts two notes of a chord a semitone apart, which hums', () => {
    for (const chords of Object.values(CHORDS)) {
      for (const chord of chords) {
        const sorted = [...chord].sort((a, b) => a - b);
        sorted.slice(1).forEach((note, index) => {
          expect(note / (sorted[index] ?? note)).toBeGreaterThan(SEMITONE ** 1.5);
        });
      }
    }
  });
});
