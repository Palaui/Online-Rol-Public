import type Phaser from 'phaser';
import type { VeinMood } from '../../core/decisions/decisions.ts';
import { hash } from '../../core/noise.ts';
import { isWater, type WorldMap, worldTerrainAt } from '../../core/world/worldMap.ts';
import { reliefDigest } from '../../core/world/worldRelief.ts';

interface Glint {
  readonly x: number;
  readonly y: number;
  readonly seed: number;
}

const MOST_GLINTS = 70;
const SALT = 37;
const GLINT_KEY = 'world-glint';
const GLINT_PIXELS = 32;
const GLINT_DEPTH = 1.25;
const GLINT_ALPHA = 0.55;
const GLINT_MILLISECONDS = 3200;
const DRIFT_MILLISECONDS = 5000;
const NIGHT_DIM = 0.6;
const MOOD_GLINTS: Readonly<
  Record<VeinMood, { readonly tint: number; readonly strength: number }>
> = {
  overloaded: { tint: 0x8ff0ff, strength: 1.6 },
  healing: { tint: 0xffffff, strength: 1.15 },
  weak: { tint: 0xbfae8a, strength: 0.4 },
};

export function waterGlints(world: WorldMap): readonly Glint[] {
  const cells = [
    ...world.rivers.flatMap((river) => river.cells),
    ...Array.from({ length: world.width * world.height }, (_, index) => ({
      x: index % world.width,
      y: Math.floor(index / world.width),
    })).filter((tile) => isWater(worldTerrainAt(world, tile))),
  ];
  const picked = cells
    .map((tile) => ({ tile, order: hash(tile.x, tile.y, SALT) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, MOST_GLINTS);
  return picked.map(({ tile, order }) => ({
    x: tile.x + 0.25 + 0.5 * hash(tile.x, tile.y, SALT + 1),
    y: tile.y + 0.25 + 0.5 * hash(tile.x, tile.y, SALT + 2),
    seed: order,
  }));
}

export function glintAt(milliseconds: number, seed: number): number {
  const wave = Math.sin((milliseconds / GLINT_MILLISECONDS + seed) * Math.PI * 2);
  return wave > 0 ? wave ** 4 : 0;
}

export class WaterGlints {
  private readonly scene: Phaser.Scene;
  private readonly cell: number;
  private readonly still: boolean;
  private glints: { readonly glint: Glint; readonly image: Phaser.GameObjects.Image }[] = [];
  private key = '';
  private world: WorldMap | null = null;
  private mood: VeinMood | null = null;

  constructor(scene: Phaser.Scene, cell: number) {
    this.scene = scene;
    this.cell = cell;
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  set(world: WorldMap): void {
    if (world === this.world || this.still) {
      return;
    }
    this.world = world;
    const key = reliefDigest(world);
    if (key === this.key) {
      return;
    }
    this.key = key;
    for (const { image } of this.glints) {
      image.destroy();
    }
    const texture = this.texture();
    this.glints = waterGlints(world).map((glint) => ({
      glint,
      image: this.scene.add
        .image(glint.x * this.cell, glint.y * this.cell, texture)
        .setDepth(GLINT_DEPTH)
        .setBlendMode(1)
        .setTint(this.mood ? MOOD_GLINTS[this.mood].tint : 0xffffff)
        .setAlpha(0),
    }));
  }

  setMood(mood: VeinMood | null): void {
    if (mood === this.mood) {
      return;
    }
    this.mood = mood;
    const tint = mood ? MOOD_GLINTS[mood].tint : 0xffffff;
    for (const { image } of this.glints) {
      image.setTint(tint);
    }
  }

  tick(milliseconds: number, zoom: number, night: number): void {
    const size = Math.max(this.cell * 0.35, 6 / zoom) / GLINT_PIXELS;
    const mood = this.mood ? MOOD_GLINTS[this.mood].strength : 1;
    const strength = Math.min(1, GLINT_ALPHA * mood) * (1 - NIGHT_DIM * night);
    for (const { glint, image } of this.glints) {
      const drift = Math.sin((milliseconds / DRIFT_MILLISECONDS + glint.seed) * Math.PI * 2);
      image
        .setPosition((glint.x + drift * 0.08) * this.cell, glint.y * this.cell)
        .setScale(size * 1.6, size * 0.5)
        .setAlpha(strength * glintAt(milliseconds, glint.seed));
    }
  }

  private texture(): string {
    const { textures } = this.scene;
    if (!textures.exists(GLINT_KEY)) {
      const canvas = textures.createCanvas(GLINT_KEY, GLINT_PIXELS, GLINT_PIXELS);
      const context = canvas?.getContext();
      if (canvas && context) {
        const half = GLINT_PIXELS / 2;
        const gradient = context.createRadialGradient(half, half, 0, half, half, half);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.4, 'rgba(220,240,255,0.6)');
        gradient.addColorStop(1, 'rgba(220,240,255,0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, GLINT_PIXELS, GLINT_PIXELS);
        canvas.refresh();
      }
    }
    return GLINT_KEY;
  }
}
