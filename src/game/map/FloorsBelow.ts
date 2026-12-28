import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { isExplored, isFoggy } from '../../core/map/fog.ts';
import { EVERYONE, mapSeenBy } from '../../core/map/secrets.ts';
import type { GameState } from '../../core/state/gameState.ts';
import type { ArtLoader } from './ArtLoader.ts';
import { hasArt } from './artKit.ts';
import { paintArt } from './artPainter.ts';
import { terrainKeyOf } from './terrainKey.ts';
import { paintTerrain, type TileLayout } from './terrainPainter.ts';

const BELOW_TILE = 24;
const BELOW_VEIL = 0x151824;
const BELOW_VEIL_ALPHA = 0.6;
const DEEPER_VEIL_ALPHA = 0.35;
const DEEPEST_FLOORS = 3;
const BELOW_SPREAD = 2;
const BELOW_BLUR: readonly (readonly [number, number])[] = [
  [0, 0],
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

interface FloorBelow {
  readonly map: BattleMap;
  readonly shown: BattleMap;
  readonly fogged: boolean;
  readonly x: number;
  readonly y: number;
}

function floorsUnder(state: GameState, map: BattleMap, viewer: string | null): FloorBelow[] {
  const floors: FloorBelow[] = [];
  const seen = new Set([map.id]);
  let above = map;
  let x = 0;
  let y = 0;
  while (above.below && floors.length < DEEPEST_FLOORS) {
    const lower = state.maps[above.below.map];
    if (!lower || seen.has(lower.id)) {
      break;
    }
    seen.add(lower.id);
    x -= above.below.x;
    y -= above.below.y;
    floors.push({
      map: lower,
      shown: mapSeenBy(lower, viewer),
      fogged: viewer !== EVERYONE && isFoggy(lower),
      x,
      y,
    });
    above = lower;
  }
  return floors;
}

export class FloorsBelow {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.RenderTexture;
  private readonly scratch: Phaser.GameObjects.Graphics;
  private readonly art: ArtLoader;
  private painted = '';

  constructor(
    scene: Phaser.Scene,
    depth: number,
    scratch: Phaser.GameObjects.Graphics,
    art: ArtLoader,
  ) {
    this.scene = scene;
    this.image = scene.add.renderTexture(0, 0, 1, 1).setOrigin(0).setDepth(depth).setVisible(false);
    this.scratch = scratch;
    this.art = art;
  }

  forget() {
    this.painted = '';
  }

  hide() {
    this.image.setVisible(false);
  }

  draw(state: GameState, map: BattleMap, layout: TileLayout, viewer: string | null) {
    const floors = floorsUnder(state, map, viewer);
    if (floors.length === 0) {
      this.image.setVisible(false);
      this.painted = '';
      return;
    }
    const left = Math.min(...floors.map((floor) => floor.x));
    const top = Math.min(...floors.map((floor) => floor.y));
    const right = Math.max(...floors.map((floor) => floor.x + floor.map.width));
    const bottom = Math.max(...floors.map((floor) => floor.y + floor.map.height));
    const key = floors
      .map(
        (floor) =>
          `${floor.x},${floor.y}|${terrainKeyOf(floor.shown)}|${floor.fogged ? (floor.map.explored ?? '') : 'all'}`,
      )
      .join('||');
    if (key !== this.painted) {
      this.paint(floors, { left, top, width: right - left, height: bottom - top });
      this.painted = key;
    }
    this.image
      .setVisible(true)
      .setPosition(layout.left + (left - 1) * layout.size, layout.top + (top - 1) * layout.size)
      .setScale(layout.size / BELOW_TILE);
  }

  private paint(
    floors: readonly FloorBelow[],
    bounds: { left: number; top: number; width: number; height: number },
  ) {
    const width = (bounds.width + 2) * BELOW_TILE;
    const height = (bounds.height + 2) * BELOW_TILE;
    const stack = this.scene.make.renderTexture({ width, height }, false);
    const veil = this.scene.make.graphics({}, false);
    [...floors].reverse().forEach((floor, index) => {
      const atX = (floor.x - bounds.left) * BELOW_TILE;
      const atY = (floor.y - bounds.top) * BELOW_TILE;
      const flat = this.flatFloor(floor);
      stack.stamp(flat.texture.key, undefined, atX, atY, { originX: 0, originY: 0 });
      veil.clear();
      if (floor.fogged) {
        veil.fillStyle(BELOW_VEIL, 1);
        for (let row = 0; row < floor.map.height; row += 1) {
          for (let column = 0; column < floor.map.width; column += 1) {
            if (!isExplored(floor.map, { x: column, y: row })) {
              veil.fillRect(
                atX + (column + 1) * BELOW_TILE,
                atY + (row + 1) * BELOW_TILE,
                BELOW_TILE,
                BELOW_TILE,
              );
            }
          }
        }
      }
      const nearest = index === floors.length - 1;
      veil
        .fillStyle(BELOW_VEIL, nearest ? BELOW_VEIL_ALPHA : DEEPER_VEIL_ALPHA)
        .fillRect(0, 0, width, height);
      stack.draw(veil).render();
      flat.destroy();
    });
    this.image.resize(width, height).clear();
    BELOW_BLUR.forEach(([dx, dy], index) => {
      this.image.stamp(stack.texture.key, undefined, dx * BELOW_SPREAD, dy * BELOW_SPREAD, {
        alpha: 1 / (index + 1),
        originX: 0,
        originY: 0,
      });
    });
    this.image.render();
    veil.destroy();
    stack.destroy();
  }

  private flatFloor(floor: FloorBelow): Phaser.GameObjects.RenderTexture {
    const flat = this.scene.make.renderTexture(
      {
        width: (floor.map.width + 2) * BELOW_TILE,
        height: (floor.map.height + 2) * BELOW_TILE,
      },
      false,
    );
    const area = { size: BELOW_TILE, left: BELOW_TILE, top: BELOW_TILE };
    if (hasArt(floor.shown.style)) {
      this.art.loadDecor(floor.shown);
      paintArt(this.scene, flat, floor.shown, area, this.scratch);
    } else {
      paintTerrain(this.scratch, floor.shown, area);
      flat.draw(this.scratch);
    }
    flat.render();
    this.scratch.clear();
    return flat;
  }
}
