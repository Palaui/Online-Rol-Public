import type Phaser from 'phaser';
import { hash } from '../../core/noise.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';

const CLOUD_KEY = 'world-cloud';
const CLOUD_PIXELS = 128;
const CLOUDS = 5;
const CLOUD_ALPHA = 0.16;
const CLOUD_CELLS = 12;
const CLOUD_CELLS_PER_SECOND = 0.35;
const BIRDS = 3;
const FLIGHT_MILLISECONDS = 26000;
const WING_MILLISECONDS = 140;
const LIFE_DEPTH = 1.7;
const BIRD_DEPTH = 5;

export class WorldLife {
  private readonly scene: Phaser.Scene;
  private readonly cell: number;
  private readonly still: boolean;
  private clouds: Phaser.GameObjects.Image[] = [];
  private birds?: Phaser.GameObjects.Graphics;
  private world?: WorldMap;
  private key = '';
  private stillKey = '';

  constructor(scene: Phaser.Scene, cell: number) {
    this.scene = scene;
    this.cell = cell;
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  set(world: WorldMap): void {
    const key = `${world.width}x${world.height}`;
    if (key === this.key) {
      return;
    }
    this.key = key;
    this.world = world;
    this.build();
  }

  private build(): void {
    if (this.birds) {
      return;
    }
    const { textures } = this.scene;
    if (!textures.exists(CLOUD_KEY)) {
      const canvas = textures.createCanvas(CLOUD_KEY, CLOUD_PIXELS, CLOUD_PIXELS);
      const context = canvas?.getContext();
      if (canvas && context) {
        const half = CLOUD_PIXELS / 2;
        for (const [dx, dy, size] of [
          [0, 0, 0.5],
          [-0.22, 0.06, 0.34],
          [0.24, 0.08, 0.32],
          [0.05, -0.16, 0.3],
        ] as const) {
          const gradient = context.createRadialGradient(
            half + dx * CLOUD_PIXELS,
            half + dy * CLOUD_PIXELS,
            0,
            half + dx * CLOUD_PIXELS,
            half + dy * CLOUD_PIXELS,
            size * half,
          );
          gradient.addColorStop(0, 'rgba(0,0,0,0.6)');
          gradient.addColorStop(1, 'rgba(0,0,0,0)');
          context.fillStyle = gradient;
          context.fillRect(0, 0, CLOUD_PIXELS, CLOUD_PIXELS);
        }
        canvas.refresh();
      }
    }
    this.clouds = Array.from({ length: CLOUDS }, (_, index) =>
      this.scene.add
        .image(0, 0, CLOUD_KEY)
        .setDepth(LIFE_DEPTH)
        .setAlpha(CLOUD_ALPHA)
        .setScale(((CLOUD_CELLS + hash(index, 0, 13) * 6) * this.cell) / CLOUD_PIXELS),
    );
    this.birds = this.scene.add.graphics().setDepth(BIRD_DEPTH);
  }

  tick(time: number, zoom: number, night: number): void {
    const { world, birds } = this;
    if (!world || !birds) {
      return;
    }
    const stillKey = `${this.key}|${zoom.toFixed(3)}|${night.toFixed(2)}`;
    if (this.still && stillKey === this.stillKey) {
      return;
    }
    this.stillKey = stillKey;
    const moment = this.still ? 0 : time;
    const cell = this.cell;
    const width = world.width * cell;
    const height = world.height * cell;
    this.clouds.forEach((cloud, index) => {
      const span = width + cloud.displayWidth;
      const start = hash(index, 1, 13) * span;
      const x =
        ((start + (moment / 1000) * CLOUD_CELLS_PER_SECOND * cell) % span) - cloud.displayWidth / 2;
      const y = (0.1 + 0.8 * hash(index, 2, 13)) * height;
      cloud.setPosition(x, y);
    });
    birds.clear();
    birds.lineStyle(Math.max(1.2 / zoom, cell * 0.05), 0x1f2433, 0.7);
    for (let bird = 0; bird < BIRDS; bird += 1) {
      const leg = Math.floor(moment / FLIGHT_MILLISECONDS);
      const along = (moment % FLIGHT_MILLISECONDS) / FLIGHT_MILLISECONDS;
      const x = -0.1 * width + along * 1.2 * width + bird * cell * 0.9;
      const y =
        (0.25 + 0.5 * hash(leg, 7, 21)) * height +
        bird * cell * 0.5 * (bird % 2 === 0 ? 1 : -1) +
        Math.sin(along * 12) * cell * 0.6;
      const flap = Math.sin(moment / WING_MILLISECONDS + bird) * cell * 0.12;
      const wing = cell * 0.28;
      birds.beginPath();
      birds.moveTo(x - wing, y - flap);
      birds.lineTo(x, y);
      birds.lineTo(x + wing, y - flap);
      birds.strokePath();
    }
  }
}
