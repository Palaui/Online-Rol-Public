import { describe, expect, it } from 'vitest';
import { decorEntry } from '../../src/content/decorCatalogue.ts';
import { GROUND_PIECES } from '../../src/game/map/scorchPainter.ts';

describe('ground marks painted with the map art', () => {
  it('only use pieces of the decor catalogue', () => {
    expect(GROUND_PIECES.filter((piece) => !decorEntry(piece))).toEqual([]);
  });
});
