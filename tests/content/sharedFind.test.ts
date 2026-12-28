import { describe, expect, it } from 'vitest';
import { text } from '../../src/content/text/texts.ts';

describe('a find is one for the whole party (answer 753 A)', () => {
  it('says so in the title and the hint of «Heu trobat»', () => {
    expect(text('found_title')).toContain('per a tot el grup');
    expect(text('found_hint', { name: 'Nil' })).toContain('qui l’agafa se la queda');
  });
});
