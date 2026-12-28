import type Phaser from 'phaser';
import { describe, expect, it } from 'vitest';
import type { BattleMap } from '../../src/core/map/battleMap.ts';
import { paintNight } from '../../src/game/map/nightShade.ts';

const MIDNIGHT = 0;

function recorder() {
  const rects: number[][] = [];
  const graphics = {
    clear: () => graphics,
    fillStyle: () => graphics,
    fillRect: (...rect: number[]) => {
      rects.push(rect);
      return graphics;
    },
  };
  return { rects, graphics: graphics as unknown as Phaser.GameObjects.Graphics };
}

describe('the night on a battle map', () => {
  it('darkens the painted border around the map too, not only its tiles', () => {
    const { rects, graphics } = recorder();
    const map = { style: 'forest', width: 10, height: 6 } as BattleMap;
    paintNight(graphics, map, { left: 100, top: 50, size: 20 }, MIDNIGHT);
    const [x = 0, y = 0, width = 0, height = 0] = rects[0] ?? [];
    expect(x).toBeLessThan(100 - 200);
    expect(y).toBeLessThan(50 - 120);
    expect(x + width).toBeGreaterThan(100 + 200 * 2);
    expect(y + height).toBeGreaterThan(50 + 120 * 2);
  });
});
