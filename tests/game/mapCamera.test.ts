import { describe, expect, it } from 'vitest';
import type { Fight, Fighter } from '../../src/core/fight/fight.ts';
import { type BattleMap, emptyMap } from '../../src/core/map/battleMap.ts';
import { MapCamera, screenInsets } from '../../src/game/map/mapCamera.ts';

const SCREEN = { width: 1600, height: 900 };
const NO_INSETS = { top: 0, left: 0, right: 0, bottom: 0 };

function fightAt(map: BattleMap, x: number, y: number): { fight: Fight; fighter: Fighter } {
  const fighter = {
    id: 'hero',
    side: 'party',
    tile: { x, y },
    source: { kind: 'character', id: 'hero' },
  } as unknown as Fighter;
  return { fight: { map: map.id, fighters: [fighter] } as unknown as Fight, fighter };
}

function screenOf(camera: MapCamera, map: BattleMap, x: number, y: number) {
  const layout = camera.layout(map);
  return { x: layout.left + (x + 0.5) * layout.size, y: layout.top + (y + 0.5) * layout.size };
}

describe('the fight camera on a computer screen (Season 26, answer 822 A)', () => {
  it('keeps the character in the middle even at the map’s edge, showing beyond it', () => {
    const map = { ...emptyMap('map_test', 'Prova', 30, 20) };
    for (const [x, y] of [
      [0, 10],
      [29, 0],
      [15, 19],
    ] as const) {
      const camera = new MapCamera(
        () => SCREEN,
        () => NO_INSETS,
        () => false,
      );
      const { fight, fighter } = fightAt(map, x, y);
      camera.follow(map, fight, fighter);
      const at = screenOf(camera, map, x, y);
      expect(at.x).toBeCloseTo(SCREEN.width / 2);
      expect(at.y).toBeCloseTo(SCREEN.height / 2);
    }
  });

  it('never lets the map leave further than its edge reaching the middle', () => {
    const map = { ...emptyMap('map_test', 'Prova', 30, 20) };
    const camera = new MapCamera(
      () => SCREEN,
      () => NO_INSETS,
      () => false,
    );
    const { fight, fighter } = fightAt(map, 0, 0);
    camera.follow(map, fight, fighter);
    camera.pan(map, 5000, 5000);
    const layout = camera.layout(map);
    expect(layout.left).toBeCloseTo(SCREEN.width / 2);
    expect(layout.top).toBeCloseTo(SCREEN.height / 2);
  });
});

function rect(left: number, top: number, width: number, height: number) {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

describe('the space left for the maps between the panels', () => {
  const panels = { topSpace: 80, gap: 12 };

  it('keeps the whole width under a top toolbar on a wide screen', () => {
    const screen = { width: 2400, height: 1100 };
    const insets = screenInsets({
      ...panels,
      screen,
      toolbar: rect(670, 22, 1048, 46),
      tabBar: rect(0, 1037, 2400, 63),
    });
    expect(insets).toEqual({ top: 80, left: 0, right: 0, bottom: 63 });
  });

  it('leaves the right side to a toolbar docked there', () => {
    const screen = { width: 1400, height: 850 };
    const insets = screenInsets({ ...panels, screen, toolbar: rect(1020, 0, 380, 778) });
    expect(insets).toEqual({ top: 0, left: 0, right: 392, bottom: 0 });
  });

  it('leaves the right side to the party panel in fights', () => {
    const screen = { width: 1400, height: 850 };
    const insets = screenInsets({ ...panels, screen, partyPanel: rect(1148, 100, 240, 300) });
    expect(insets).toEqual({ top: 80, left: 0, right: 264, bottom: 0 });
  });
});
