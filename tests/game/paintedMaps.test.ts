import { describe, expect, it } from 'vitest';
import type { BattleMap } from '../../src/core/map/battleMap.ts';
import { type MapProp, propsByTile } from '../../src/core/map/props.ts';
import { hasArt } from '../../src/game/map/artKit.ts';
import { darknessOf, lightSpots } from '../../src/game/map/lightPainter.ts';
import { deepTiles, runsOf } from '../../src/game/map/mapShape.ts';
import { mountedFacing } from '../../src/game/map/mounting.ts';

function mapOf(rows: readonly string[], props: readonly MapProp[] = []): BattleMap {
  return {
    id: 'map_test',
    name: 'Prova',
    style: 'castle',
    width: rows[0]?.length ?? 0,
    height: rows.length,
    tiles: rows.join(''),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    props,
    found: {},
    sprung: [],
  };
}

const CROSS = ['#######', '###.###', '#.....#', '###.###', '#######'];

describe('painted maps (ArtAndAudio 1.4h)', () => {
  it('leaves the walls far from any floor out, so a map can have any shape', () => {
    const map = mapOf(CROSS);
    const deep = deepTiles(map, propsByTile(map));
    expect(deep[0]).toBe(true);
    expect(deep[3]).toBe(false);
    expect(deep[2 * 7]).toBe(false);
    expect(runsOf(map, deep, true)[0]).toEqual({ x: 0, y: 0, length: 2 });
  });

  it('counts a standing prop as open ground, so the walls around it are kept', () => {
    const map = mapOf(['#####', '#####', '#####'], [{ kind: 'bench', tile: { x: 2, y: 1 } }]);
    const deep = deepTiles(map, propsByTile(map));
    expect(deep[1 * 5 + 1]).toBe(false);
    expect(deep[1]).toBe(false);
    expect(deep[0]).toBe(true);
  });

  it('hangs a window on the side of the wall that faces the room', () => {
    const map = mapOf(['###', '#..', '###']);
    expect(mountedFacing(map, { x: 0, y: 1 })).toBe('right');
    expect(mountedFacing(map, { x: 1, y: 0 })).toBe('down');
    expect(mountedFacing(map, { x: 0, y: 0 })).toBeNull();
  });

  it('lights fires, braziers and candles round and lets daylight in through windows', () => {
    const map = mapOf(
      ['#####', '#...#', '#...#', '#####'],
      [
        { kind: 'window', tile: { x: 2, y: 0 } },
        { kind: 'candles', tile: { x: 1, y: 2 } },
      ],
    );
    const spots = lightSpots(map);
    const candle = spots.find((spot) => spot.x === 1.5 && spot.y === 2.5);
    const daylight = spots.find((spot) => spot.along > spot.across);
    expect(candle?.across).toBe(candle?.along);
    expect(daylight?.angle).toBe(0);
    expect(daylight?.y).toBeGreaterThan(1);
  });

  it('darkens the indoor styles that have art, and keeps the rest as they were', () => {
    expect(hasArt('castle')).toBe(true);
    expect(darknessOf('castle')).toBeGreaterThan(0);
    expect(darknessOf('plains')).toBe(0);
  });
});

describe('painted caves, mines and dungeons (ArtAndAudio 1.4h)', () => {
  it('gives every underground style its art and light, and lights glowing fungi in caves', () => {
    expect(hasArt('dungeon')).toBe(true);
    expect(hasArt('cave')).toBe(true);
    expect(hasArt('mine')).toBe(true);
    const rows = Array.from({ length: 12 }, () => '.'.repeat(12));
    const cave: BattleMap = { ...mapOf(rows), style: 'cave' };
    const fungi = lightSpots(cave);
    expect(fungi.length).toBeGreaterThan(0);
    expect(lightSpots({ ...cave, style: 'castle' })).toEqual([]);
  });
});

describe('painted towns (ArtAndAudio 1.4h)', () => {
  it('paints the town style, which stays bright in daylight', () => {
    expect(hasArt('town')).toBe(true);
    expect(darknessOf('town')).toBe(0);
  });
});

describe('painted water (ArtAndAudio 1.4h)', () => {
  it('finds a pool, its open middle and its box', async () => {
    const { waterBox, waterTiles } = await import('../../src/game/map/waterShape.ts');
    const map = mapOf(['.....', '.~~~.', '.~~~.', '.~~~.', '.....']);
    const tiles = waterTiles(map);
    expect(tiles).toHaveLength(9);
    expect(tiles.filter((tile) => tile.open)).toHaveLength(1);
    expect(waterBox(tiles)).toEqual({ x: 1, y: 1, width: 3, height: 3 });
    expect(waterBox([])).toBeNull();
  });
});

describe('water that moves the way it should (ArtAndAudio 1.4h)', () => {
  it('lets a long body flow along its length like a river and a round one drift like a pond', async () => {
    const { waterBodies } = await import('../../src/game/map/waterBodies.ts');
    const river = mapOf([
      '..~~..',
      '..~~..',
      '..~~..',
      '..~~..',
      '..~~..',
      '..~~..',
      '..~~..',
      '..~~..',
    ]);
    const [flowing] = waterBodies(river);
    expect(flowing?.kind).toBe('river');
    expect(Math.abs(flowing?.flowY ?? 0)).toBeCloseTo(1);
    const pond = mapOf(['.....', '.~~~.', '.~~~.', '.~~~.', '.....', '.....', '..~..', '.....']);
    const bodies = waterBodies(pond);
    expect(bodies).toHaveLength(2);
    expect(bodies.every((body) => body.kind === 'pond')).toBe(true);
  });
});

describe('painted outdoors (ArtAndAudio 1.4h)', () => {
  it('paints plains, forests and swamps in daylight', () => {
    for (const style of ['plains', 'forest', 'swamp'] as const) {
      expect(hasArt(style)).toBe(true);
      expect(darknessOf(style)).toBe(0);
    }
  });
});

describe('painted shores (ArtAndAudio 1.4h)', () => {
  it('traces one outer shore around a pool and one inner shore around an island', async () => {
    const { outlineLoops, shoreLoop, signedArea, grown } = await import(
      '../../src/game/map/waterOutline.ts'
    );
    const rows = ['.......', '.~~~~~.', '.~~~~~.', '.~~.~~.', '.~~~~~.', '.~~~~~.', '.......'];
    const loops = outlineLoops((x, y) => rows[y]?.[x] === '~', 7, 7);
    expect(loops).toHaveLength(2);
    expect(loops.filter((loop) => signedArea(loop) < 0)).toHaveLength(1);
    const shore = shoreLoop(loops.find((loop) => signedArea(loop) < 0) ?? [], 0);
    expect(shore.length).toBeGreaterThan(20);
    const bank = grown(shore, 0.2);
    expect(Math.abs(signedArea(bank))).toBeGreaterThan(Math.abs(signedArea(shore)));
  });
});

describe('every style is painted (ArtAndAudio 1.4h)', () => {
  it('has art for every map style', async () => {
    const { MAP_STYLES } = await import('../../src/core/map/battleMap.ts');
    expect(MAP_STYLES.filter((style) => !hasArt(style))).toEqual([]);
  });
});
