import type Phaser from 'phaser';
import type { BattleMap, MapStyle } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';
import { ART_PIXELS_PER_SQUARE, type ArtPiece, artTextureKey } from './artKit.ts';
import type { TileLayout } from './terrainPainter.ts';
import { type WaterBody, waterBodies } from './waterBodies.ts';
import type { WaterTile } from './waterShape.ts';

const CURRENT_PIECES: readonly ArtPiece[] = ['current', 'currentTwo', 'currentThree'];
const RIVER_TILES_PER_CURRENT = 6;
const POND_TILES_PER_CURRENT = 10;
const MOST_CURRENTS = 24;
const RIVER_SPEED = 0.25;
const POND_SPEED = 0.05;
const RIVER_ALPHA = 0.6;
const POND_ALPHA = 0.45;
const FADE_STEP = 0.08;
const LANE_SHARE = 0.7;
const MOST_DROPS = 3;
const DROP_TILES = 8;
const DROP_SECONDS = 8;
const DROP_REACH = 0.5;
const DROP_ALPHA = 0.4;
const QUARTER_TURN = Math.PI / 2;

const DRIPPING: readonly MapStyle[] = ['cave', 'mine', 'dungeon'];
const CURRENT_TINTS: Partial<Readonly<Record<MapStyle, number>>> = {
  cave: 0x9fbac6,
  mine: 0x9fbac6,
  dungeon: 0x9fbac6,
  swamp: 0xb8c8b8,
};
const DROP_COLOUR = 0xc8dce4;

interface Current {
  readonly image: Phaser.GameObjects.Image;
  readonly body: WaterBody;
  readonly lane: number;
  readonly start: number;
  readonly grow: number;
  shown: number;
}

interface Drop {
  readonly body: WaterBody;
  readonly seed: number;
  readonly seconds: number;
}

export class WaterEffects {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private currents: Current[] = [];
  private drops: Drop[] = [];
  private water = new Set<number>();
  private width = 0;
  private shownMap = '';

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  show(map: BattleMap | null, key: string): void {
    if (key === this.shownMap) {
      return;
    }
    this.shownMap = key;
    this.clear();
    if (!map) {
      return;
    }
    const bodies = waterBodies(map);
    this.width = map.width;
    this.water = new Set(
      bodies.flatMap((body) => body.tiles.map((tile) => tile.y * map.width + tile.x)),
    );
    const tint = CURRENT_TINTS[map.style];
    const dripping = DRIPPING.includes(map.style);
    for (const [index, body] of bodies.entries()) {
      const perCurrent = body.kind === 'river' ? RIVER_TILES_PER_CURRENT : POND_TILES_PER_CURRENT;
      const count = Math.min(MOST_CURRENTS, Math.floor(body.tiles.length / perCurrent));
      for (let step = 0; step < count; step += 1) {
        const piece = CURRENT_PIECES[step % CURRENT_PIECES.length] ?? 'current';
        if (!this.scene.textures.exists(artTextureKey(piece))) {
          continue;
        }
        const image = this.scene.add
          .image(0, 0, artTextureKey(piece))
          .setDepth(this.depth)
          .setAlpha(0);
        if (tint !== undefined) {
          image.setTint(tint);
        }
        this.currents.push({
          image,
          body,
          lane: (hash(index, step, 362) - 0.5) * body.width * LANE_SHARE,
          start: hash(index, step, 363) * body.length,
          grow: 0.8 + hash(index, step, 366) * 0.5,
          shown: 0,
        });
      }
      if (dripping && body.kind === 'pond') {
        const drops = Math.min(MOST_DROPS, Math.ceil(body.tiles.length / DROP_TILES));
        for (let step = 0; step < drops; step += 1) {
          this.drops.push({
            body,
            seed: index * 31 + step * 7.13,
            seconds: DROP_SECONDS * (0.8 + hash(index, step, 364) * 0.4),
          });
        }
      }
    }
  }

  private isWater(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && this.water.has(Math.floor(y) * this.width + Math.floor(x));
  }

  update(time: number, layout: TileLayout, graphics: Phaser.GameObjects.Graphics): void {
    const seconds = time / 1000;
    graphics.clear();
    this.moveCurrents(seconds, layout);
    this.paintDrops(seconds, layout, graphics);
  }

  private moveCurrents(seconds: number, layout: TileLayout) {
    const { size, left, top } = layout;
    for (const current of this.currents) {
      const { body } = current;
      const river = body.kind === 'river';
      const travel = (current.start + seconds * (river ? RIVER_SPEED : POND_SPEED)) % body.length;
      const along = travel - body.length / 2;
      const x = body.centreX + body.flowX * along - body.flowY * current.lane;
      const y = body.centreY + body.flowY * along + body.flowX * current.lane;
      const ends = Math.sin((Math.PI * travel) / body.length);
      const wanted = this.isWater(x, y) ? ends : 0;
      current.shown += (wanted - current.shown) * FADE_STEP;
      current.image
        .setPosition(left + x * size, top + y * size)
        .setScale((size / ART_PIXELS_PER_SQUARE) * current.grow)
        .setRotation(Math.atan2(body.flowY, body.flowX) - QUARTER_TURN)
        .setAlpha(current.shown * (river ? RIVER_ALPHA : POND_ALPHA));
    }
  }

  private paintDrops(seconds: number, layout: TileLayout, graphics: Phaser.GameObjects.Graphics) {
    const { size, left, top } = layout;
    for (const drop of this.drops) {
      const clock = seconds / drop.seconds + drop.seed;
      const round = Math.floor(clock);
      const life = clock - round;
      const tile: WaterTile | undefined =
        drop.body.tiles[Math.floor(hash(round, drop.seed, 365) * drop.body.tiles.length)];
      if (!tile?.open) {
        continue;
      }
      const radius = life * DROP_REACH * size;
      graphics.lineStyle(Math.max(1, size * 0.03), DROP_COLOUR, (1 - life) * DROP_ALPHA);
      graphics.strokeEllipse(
        left + (tile.x + 0.5) * size,
        top + (tile.y + 0.5) * size,
        radius * 2,
        radius * 1.6,
      );
    }
  }

  clear(): void {
    for (const current of this.currents) {
      current.image.destroy();
    }
    this.currents = [];
    this.drops = [];
    this.water = new Set();
  }
}
