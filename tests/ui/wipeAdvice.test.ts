import { describe, expect, it } from 'vitest';
import { adviceWords } from '../../src/ui/lessonCard.ts';

describe('Quim after a wipe (videogame playtest, stall 2)', () => {
  it('first says what was lost and to rest, then gives his advice', () => {
    const words = adviceWords('skills');
    expect(words).toMatch(/deixat una gemma/);
    expect(words).toMatch(/descanseu/);
    expect(words).toMatch(/habilitats/);
    expect(words.indexOf('descanseu')).toBeLessThan(words.indexOf('habilitats'));
  });
});
