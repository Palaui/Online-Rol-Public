import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import catalan from '../../src/content/text/ca.json' with { type: 'json' };
import { text } from '../../src/content/text/texts.ts';

describe('game texts (Screens 1.1)', () => {
  it('has every text written', () => {
    for (const value of Object.values(catalan)) {
      expect(value.trim()).not.toBe('');
    }
  });

  it('writes each text once, so none hides another', () => {
    const source = readFileSync('src/content/text/ca.json', 'utf8');
    const keys = [...source.matchAll(/^ {2}"([^"]+)":/gm)].map((found) => found[1]);
    expect(keys.filter((key, at) => keys.indexOf(key) !== at)).toEqual([]);
  });

  it('fills in values and leaves unknown ones visible', () => {
    expect(text('rarity', { value: 3 })).toBe('Raresa 3');
    expect(text('rarity')).toBe('Raresa {value}');
  });
});
