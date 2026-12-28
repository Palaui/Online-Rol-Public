import { describe, expect, it } from 'vitest';
import { text } from '../../src/content/text/texts.ts';

describe('the master’s roads panel (chapter 1 playtest)', () => {
  it('tells apart the road maps and the paths listed below', () => {
    for (const key of ['road_day', 'road_night'] as const) {
      const line = text(key, { value: 9, paths: 15 });
      expect(line).toMatch(/9 mapes de trobada/);
      expect(line).toMatch(/15 camins/);
    }
  });
});
