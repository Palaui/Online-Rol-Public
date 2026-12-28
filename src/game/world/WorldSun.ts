import type Phaser from 'phaser';
import { fillLight, type Sunlight, sunKey, sunlightAt } from '../../core/world/sun.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';
import { fractal, HEIGHT_RANGE, LOWEST_HEIGHT } from '../../core/world/worldRelief.ts';
import { MULTIPLY_BLEND } from '../map/lightPainter.ts';

const SUN_KEY = 'painted-world-sun';
const MIST_KEY = 'painted-world-mist';
const GLOW_KEY = 'painted-world-glow';
const MIST_PER_CELL = 4;
const GLOW_PIXELS = 64;
const ADD_BLEND = 1;
const LINEAR_FILTER = 0;
const TRAVEL_REFRESH_MILLISECONDS = 120;
const SHADOW_REACH = 0.08;
const HEIGHT_CELLS = 0.55;
const MARCH_STEPS = 22;
const MARCH_STRIDE = 2;
const SOFT_EDGE = 0.12;
const CAST_DARKNESS = 0.85;

interface March {
  readonly dx: number;
  readonly dy: number;
  readonly rise: number;
}

function shadowAt(surface: Surface, index: number, march: March): number {
  const x0 = index % surface.width;
  const y0 = Math.floor(index / surface.width);
  const start = surface.heights[index] ?? 0;
  let deepest = 0;
  for (let step = 1; step <= MARCH_STEPS; step += 1) {
    const x = Math.round(x0 + march.dx * step);
    const y = Math.round(y0 + march.dy * step);
    if (x < 0 || y < 0 || x >= surface.width || y >= surface.height) {
      break;
    }
    const above = (surface.heights[y * surface.width + x] ?? 0) - (start + march.rise * step);
    if (above > deepest) {
      deepest = above;
    }
  }
  return Math.min(1, deepest / SOFT_EDGE);
}

export interface Glow {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly colour: number;
  readonly strength: number;
}

interface Surface {
  readonly width: number;
  readonly height: number;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
  readonly nz: Float32Array;
  readonly heights: Float32Array;
  readonly relief: Float32Array;
}

function decode(pixels: Uint8ClampedArray, width: number, height: number): Surface {
  const size = width * height;
  const surface: Surface = {
    width,
    height,
    nx: new Float32Array(size),
    ny: new Float32Array(size),
    nz: new Float32Array(size),
    heights: new Float32Array(size),
    relief: new Float32Array(size),
  };
  for (let index = 0; index < size; index += 1) {
    const at = index * 4;
    const x = ((pixels[at] ?? 128) - 127.5) / 127.5;
    const y = ((pixels[at + 1] ?? 128) - 127.5) / 127.5;
    surface.nx[index] = x;
    surface.ny[index] = y;
    surface.nz[index] = Math.sqrt(Math.max(0, 1 - x * x - y * y));
    surface.heights[index] =
      (((pixels[at + 2] ?? 0) / 255) * HEIGHT_RANGE + LOWEST_HEIGHT) * HEIGHT_CELLS;
    surface.relief[index] = (pixels[at + 3] ?? 0) / 255;
  }
  return surface;
}

function glowTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(GLOW_KEY)) {
    return;
  }
  const canvas = scene.textures.createCanvas(GLOW_KEY, GLOW_PIXELS, GLOW_PIXELS);
  const context = canvas?.getContext();
  if (!canvas || !context) {
    return;
  }
  const half = GLOW_PIXELS / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.8)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, GLOW_PIXELS, GLOW_PIXELS);
  canvas.refresh();
}

export class WorldSun {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private surface: Surface | null = null;
  private sun?: Phaser.GameObjects.Image;
  private mist?: Phaser.GameObjects.Image;
  private casters?: Phaser.GameObjects.Image;
  private glows: Phaser.GameObjects.Image[] = [];
  private lit = Number.NaN;
  private litAt = 0;
  private worldWidth = 0;
  private worldHeight = 0;
  private cell = 1;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  setSurface(pixels: Uint8ClampedArray, width: number, height: number): void {
    this.surface = decode(pixels, width, height);
    if (this.scene.textures.exists(SUN_KEY)) {
      this.sun?.destroy();
      this.sun = undefined;
      this.scene.textures.remove(SUN_KEY);
    }
    this.scene.textures.createCanvas(SUN_KEY, width, height)?.setFilter(LINEAR_FILTER);
    this.lit = Number.NaN;
  }

  surfaceFromImage(key: string): void {
    const source = this.scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      return;
    }
    context.drawImage(source, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    this.setSurface(pixels, canvas.width, canvas.height);
  }

  setMist(world: WorldMap, wetAt: (x: number, y: number) => number): void {
    if (this.scene.textures.exists(MIST_KEY)) {
      this.mist?.destroy();
      this.mist = undefined;
      this.scene.textures.remove(MIST_KEY);
    }
    const width = world.width * MIST_PER_CELL;
    const height = world.height * MIST_PER_CELL;
    const canvas = this.scene.textures.createCanvas(MIST_KEY, width, height);
    const context = canvas?.getContext();
    if (!canvas || !context) {
      return;
    }
    const data = context.createImageData(width, height);
    for (let py = 0; py < height; py += 1) {
      for (let px = 0; px < width; px += 1) {
        const x = (px + 0.5) / MIST_PER_CELL;
        const y = (py + 0.5) / MIST_PER_CELL;
        const puff = fractal(x * 0.7, y * 0.7, 151, 4, false);
        const amount = Math.min(1, Math.max(0, wetAt(x, y) * 1.4 + (puff - 0.55) * 1.6));
        const at = (py * width + px) * 4;
        data.data.set([238, 242, 246, 255 * amount * 0.85], at);
      }
    }
    context.putImageData(data, 0, 0);
    canvas.refresh();
    canvas.setFilter(LINEAR_FILTER);
    this.lit = Number.NaN;
  }

  setCasters(key: string, scale: number): void {
    this.casters?.destroy();
    this.casters = this.scene.add
      .image(0, 0, key)
      .setOrigin(0)
      .setDepth(this.depth)
      .setTint(0x000000)
      .setScale(scale)
      .setVisible(false);
    this.lit = Number.NaN;
  }

  setGlows(glows: readonly Glow[]): void {
    glowTexture(this.scene);
    for (const glow of this.glows) {
      glow.destroy();
    }
    this.glows = glows.map((glow) =>
      this.scene.add
        .image(glow.x, glow.y, GLOW_KEY)
        .setDepth(this.depth + 0.06)
        .setBlendMode(ADD_BLEND)
        .setTint(glow.colour)
        .setDisplaySize(glow.size, glow.size)
        .setData('strength', glow.strength)
        .setVisible(false),
    );
    this.lit = Number.NaN;
  }

  hide(): void {
    this.sun?.setVisible(false);
    this.mist?.setVisible(false);
    this.casters?.setVisible(false);
    for (const glow of this.glows) {
      glow.setVisible(false);
    }
  }

  show(
    time: number,
    worldWidth: number,
    worldHeight: number,
    cell: number,
    travelling = false,
  ): void {
    this.cell = cell;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    const key = sunKey(time);
    const now = performance.now();
    if (key === this.lit || (travelling && now - this.litAt < TRAVEL_REFRESH_MILLISECONDS)) {
      return;
    }
    this.lit = key;
    this.litAt = now;
    const light = sunlightAt(time);
    this.paintSun(light);
    this.place(light);
  }

  private place(light: Sunlight): void {
    const { scene } = this;
    const sunTexture = scene.textures.exists(SUN_KEY);
    if (sunTexture && !this.sun) {
      this.sun = scene.add
        .image(0, 0, SUN_KEY)
        .setOrigin(0)
        .setDepth(this.depth + 0.02)
        .setBlendMode(MULTIPLY_BLEND);
    }
    if (this.surface && this.sun) {
      this.sun
        .setScale(this.worldWidth / this.surface.width, this.worldHeight / this.surface.height)
        .setVisible(true);
    }
    if (scene.textures.exists(MIST_KEY) && !this.mist) {
      this.mist = scene.add
        .image(0, 0, MIST_KEY)
        .setOrigin(0)
        .setDepth(this.depth + 0.04);
    }
    if (this.mist) {
      const source = scene.textures.get(MIST_KEY).getSourceImage();
      this.mist
        .setScale(this.worldWidth / source.width, this.worldHeight / source.height)
        .setAlpha(light.mist * 0.8)
        .setVisible(light.mist > 0.02);
    }
    if (this.casters) {
      const cell = this.worldWidth / Math.max(1, this.surface?.width ?? 1);
      const reach = this.cell * SHADOW_REACH;
      this.casters
        .setPosition(light.shadow.x * reach, light.shadow.y * reach)
        .setAlpha(light.shadow.alpha)
        .setVisible(light.shadow.alpha > 0.01 && cell > 0);
    }
    for (const glow of this.glows) {
      glow
        .setAlpha(Math.min(1, light.night * 1.1) * Number(glow.getData('strength') ?? 1))
        .setVisible(light.night > 0.05);
    }
  }

  private paintSun(light: Sunlight): void {
    const surface = this.surface;
    const texture = this.scene.textures.exists(SUN_KEY)
      ? (this.scene.textures.get(SUN_KEY) as Phaser.Textures.CanvasTexture)
      : null;
    const context = texture?.getContext();
    if (!surface || !texture || !context) {
      return;
    }
    const fill = fillLight();
    const size = surface.width * surface.height;
    const data = context.createImageData(surface.width, surface.height);
    const pixels = data.data;
    const [red, green, blue] = light.tint;
    const flat = Math.hypot(light.x, light.y) || 1;
    const perCell = surface.width / Math.max(1, this.worldWidth / this.cell);
    const march = {
      dx: (light.x / flat) * MARCH_STRIDE,
      dy: (light.y / flat) * MARCH_STRIDE,
      rise: (Math.max(0.05, light.z) / flat) * (MARCH_STRIDE / perCell),
    };
    const flatSun = light.ambient + light.strength * Math.max(0, light.z) + light.fill * fill.z;
    for (let index = 0; index < size; index += 1) {
      const relief = surface.relief[index] ?? 0;
      const nx = surface.nx[index] ?? 0;
      const ny = surface.ny[index] ?? 0;
      const nz = surface.nz[index] ?? 1;
      const shade = relief > 0.1 && light.up ? shadowAt(surface, index, march) : 0;
      const sun =
        Math.max(0, nx * light.x + ny * light.y + nz * light.z) * (1 - shade * CAST_DARKNESS);
      const filled = Math.max(0, nx * fill.x + ny * fill.y + nz * fill.z);
      const shaped = light.ambient + light.strength * sun + light.fill * filled;
      const value = Math.min(1.05, flatSun + (shaped - flatSun) * relief);
      const at = index * 4;
      pixels[at] = 255 * value * red;
      pixels[at + 1] = 255 * value * green;
      pixels[at + 2] = 255 * value * blue;
      pixels[at + 3] = 255;
    }
    context.putImageData(data, 0, 0);
    texture.refresh();
  }
}
