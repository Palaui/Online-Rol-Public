import { describe, expect, it } from 'vitest';
import { keyTile, tileKey } from '../../../src/core/map/battleMap.ts';

describe('tile keys (Mechanics 6.3)', () => {
  it('turn a tile into a key and back', () => {
    for (const tile of [
      { x: 0, y: 0 },
      { x: 12, y: 7 },
      { x: -3, y: 40 },
    ]) {
      expect(keyTile(tileKey(tile))).toEqual(tile);
    }
  });
});
