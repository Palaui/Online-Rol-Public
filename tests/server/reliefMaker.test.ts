import { describe, expect, it } from 'vitest';
import { reliefMaker } from '../../server/reliefMaker.ts';
import { emptyWorld } from '../../src/core/world/worldMap.ts';
import { reliefDigest } from '../../src/core/world/worldRelief.ts';

describe('the world relief on the server (Art 2, answer 340 A)', () => {
  it('makes the three layers as PNG images once, and keeps them for the same world', async () => {
    const world = { ...emptyWorld('Illa', 8, 8), tiles: '.'.repeat(64) };
    const maker = reliefMaker();
    const first = await maker.imagesFor(world);
    expect(first.digest).toBe(reliefDigest(world));
    for (const layer of [first.under, first.surface, first.top]) {
      expect(layer.startsWith('data:image/png;base64,iVBORw0KGgo')).toBe(true);
    }
    expect(await maker.imagesFor(world)).toBe(first);
    const changed = await maker.imagesFor({ ...world, tiles: `~${'.'.repeat(63)}` });
    expect(changed.digest).not.toBe(first.digest);
  });
});
