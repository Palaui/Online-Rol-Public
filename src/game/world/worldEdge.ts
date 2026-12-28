import type Phaser from 'phaser';
import { hash } from '../../core/noise.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';

const EDGE_KEY = 'world-edge';
const EDGE_PIXELS = 6;
const BAND_CELLS = 9;
const WOBBLE_CELLS = 3;
const WOBBLE_STEP = 6;
const NIGHT = [21, 24, 36] as const;
const OPAQUE_FROM = 0.7;

function smooth(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function wobble(x: number, y: number): number {
  const gx = Math.floor(x / WOBBLE_STEP);
  const gy = Math.floor(y / WOBBLE_STEP);
  const fx = smooth(0, 1, x / WOBBLE_STEP - gx);
  const fy = smooth(0, 1, y / WOBBLE_STEP - gy);
  const corner = (dx: number, dy: number) => hash(gx + dx, gy + dy, 71);
  const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * fx;
  const bottom = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * fx;
  return top + (bottom - top) * fy;
}

export function edgeShade(world: WorldMap, x: number, y: number): number {
  const fromEdge = Math.min(x, y, world.width - x, world.height - y);
  const band = BAND_CELLS + (wobble(x, y) - 0.5) * 2 * WOBBLE_CELLS;
  return 1 - smooth(0, Math.max(1, band), fromEdge);
}

export class WorldEdge {
  private readonly scene: Phaser.Scene;
  private readonly cell: number;
  private image?: Phaser.GameObjects.Image;
  private painted = '';

  constructor(scene: Phaser.Scene, cell: number) {
    this.scene = scene;
    this.cell = cell;
  }

  show(world: WorldMap, depth: number): void {
    const key = `${world.width}x${world.height}`;
    if (this.painted === key) {
      return;
    }
    const { textures } = this.scene;
    this.image?.destroy();
    if (textures.exists(EDGE_KEY)) {
      textures.remove(EDGE_KEY);
    }
    const width = world.width * EDGE_PIXELS;
    const height = world.height * EDGE_PIXELS;
    const canvas = textures.createCanvas(EDGE_KEY, width, height);
    const context = canvas?.getContext();
    if (!canvas || !context) {
      return;
    }
    const pixels = context.createImageData(width, height);
    for (let py = 0; py < height; py += 1) {
      for (let px = 0; px < width; px += 1) {
        const shade = edgeShade(world, (px + 0.5) / EDGE_PIXELS, (py + 0.5) / EDGE_PIXELS);
        if (shade <= 0) {
          continue;
        }
        const at = (py * width + px) * 4;
        pixels.data[at] = NIGHT[0];
        pixels.data[at + 1] = NIGHT[1];
        pixels.data[at + 2] = NIGHT[2];
        pixels.data[at + 3] = Math.round(255 * smooth(0, OPAQUE_FROM, shade));
      }
    }
    context.putImageData(pixels, 0, 0);
    canvas.refresh();
    this.image = this.scene.add
      .image(0, 0, EDGE_KEY)
      .setOrigin(0)
      .setDepth(depth)
      .setScale(this.cell / EDGE_PIXELS);
    this.painted = key;
  }
}
