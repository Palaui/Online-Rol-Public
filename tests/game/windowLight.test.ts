import { describe, expect, it } from 'vitest';
import type { BattleMap } from '../../src/core/map/battleMap.ts';
import { windowDaylight, windowKey } from '../../src/core/world/sun.ts';
import { hasWindows } from '../../src/game/map/decorArt.ts';
import { lightSpots } from '../../src/game/map/lightPainter.ts';

const HOUR = 60;
const room: BattleMap = {
  id: 'map_test',
  name: 'Prova',
  style: 'castle',
  width: 5,
  height: 4,
  tiles: ['#####', '#...#', '#...#', '#####'].join(''),
  foes: [],
  vendors: [],
  people: [],
  exits: [],
  secrets: [],
  props: [{ kind: 'window', tile: { x: 2, y: 0 } }],
  found: {},
  sprung: [],
};
const beamAt = (hour: number) =>
  lightSpots(room, windowDaylight(hour * HOUR)).find((spot) => spot.along > spot.across);

describe('window light follows the hour (answer 613 A)', () => {
  it('leans one way in the morning and the other in the evening, straight at noon', () => {
    expect(beamAt(13)?.angle).toBeCloseTo(0);
    expect(beamAt(8)?.angle ?? 0).toBeLessThan(0);
    expect(beamAt(18)?.angle ?? 0).toBeGreaterThan(0);
  });

  it('is longer and warmer with the sun low, and gone at night', () => {
    expect(beamAt(8)?.along ?? 0).toBeGreaterThan(beamAt(13)?.along ?? 0);
    const red = (colour: number) => (colour >> 16) & 0xff;
    const blue = (colour: number) => colour & 0xff;
    const evening = beamAt(19)?.color ?? 0;
    const noon = beamAt(13)?.color ?? 0;
    expect(red(evening) / blue(evening)).toBeGreaterThan(red(noon) / blue(noon));
    expect(beamAt(23)).toBeUndefined();
  });

  it('is baked again only every half hour of game time', () => {
    expect(windowKey(13 * HOUR)).toBe(windowKey(13 * HOUR + 10));
    expect(windowKey(13 * HOUR)).not.toBe(windowKey(14 * HOUR));
  });

  it('only makes maps with windows repaint as the hours pass', () => {
    expect(hasWindows(room)).toBe(true);
    expect(hasWindows({ ...room, props: [] })).toBe(false);
  });
});
