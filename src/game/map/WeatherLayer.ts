import type Phaser from 'phaser';
import type { Weather } from '../../core/world/weather.ts';

const RAIN_DROPS = 140;
const STORM_DROPS = 220;
const SNOW_FLAKES = 110;
const MIST_TEXTURE = 'weather_mist';
const MIST_SIZE = 512;
const MIST_BLOBS = 70;
const FOG_LAYERS = [
  { alpha: 0.55, scale: 1, speed: 0.012 },
  { alpha: 0.4, scale: 1.7, speed: -0.007 },
] as const;
const CLOUD_LAYER = { alpha: 0.32, scale: 2.4, speed: 0.01 };
const RAIN_COLOUR = 0xb8d4e8;
const SNOW_COLOUR = 0xf6fbff;
const FOG_COLOUR = 0xe8ecef;
const CLOUD_COLOUR = 0x1a2030;
const WHITE = 0xffffff;
const STORM_TINT = 0x0d1220;
const FLASH_COLOUR = 0xf4f8ff;
const FLASH_EVERY = 9000;
const FLASH_MILLISECONDS = 160;

function seeded(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43_758.5453;
  return value - Math.floor(value);
}

function wrap(value: number, span: number): number {
  return ((value % span) + span) % span;
}

function paintMist(scene: Phaser.Scene): void {
  if (scene.textures.exists(MIST_TEXTURE)) {
    return;
  }
  const canvas = scene.textures.createCanvas(MIST_TEXTURE, MIST_SIZE, MIST_SIZE);
  const context = canvas?.getContext();
  if (!canvas || !context) {
    return;
  }
  for (let index = 0; index < MIST_BLOBS; index += 1) {
    const x = seeded(index, 1) * MIST_SIZE;
    const y = seeded(index, 2) * MIST_SIZE;
    const radius = 40 + seeded(index, 3) * 120;
    const strength = 0.06 + seeded(index, 4) * 0.1;
    for (const dx of [-MIST_SIZE, 0, MIST_SIZE]) {
      for (const dy of [-MIST_SIZE, 0, MIST_SIZE]) {
        const gradient = context.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius);
        gradient.addColorStop(0, `rgba(255,255,255,${strength})`);
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        context.fillStyle = gradient;
        context.fillRect(x + dx - radius, y + dy - radius, radius * 2, radius * 2);
      }
    }
  }
  canvas.refresh();
}

export class WeatherLayer {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly mists: Phaser.GameObjects.TileSprite[];
  private readonly still: boolean;
  private weather: Weather | null = null;

  constructor(scene: Phaser.Scene, depth: number) {
    paintMist(scene);
    this.graphics = scene.add.graphics().setDepth(depth);
    this.mists = FOG_LAYERS.map(() =>
      scene.add.tileSprite(0, 0, 1, 1, MIST_TEXTURE).setOrigin(0).setDepth(depth).setVisible(false),
    );
    this.still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  place(x: number, y: number, scale: number): void {
    this.graphics.setPosition(x, y).setScale(scale);
    for (const mist of this.mists) {
      mist.setPosition(x, y).setScale(scale);
    }
  }

  set(weather: Weather | null): void {
    this.weather = weather;
    if (!weather || weather === 'clear') {
      this.graphics.clear();
    }
    if (weather !== 'fog' && weather !== 'cloudy') {
      for (const mist of this.mists) {
        mist.setVisible(false);
      }
    }
  }

  private drift(
    mist: Phaser.GameObjects.TileSprite | undefined,
    layer: { readonly alpha: number; readonly scale: number; readonly speed: number },
    tint: number,
    time: number,
    width: number,
    height: number,
  ): void {
    if (!mist) {
      return;
    }
    mist
      .setVisible(true)
      .setSize(width, height)
      .setAlpha(layer.alpha)
      .setTint(tint)
      .setTileScale(layer.scale, layer.scale);
    mist.tilePositionX = time * layer.speed;
    mist.tilePositionY = time * layer.speed * 0.35;
  }

  update(time: number, width: number, height: number): void {
    const weather = this.weather;
    if (!weather || weather === 'clear') {
      return;
    }
    const now = this.still ? 0 : time;
    const graphics = this.graphics.clear();
    switch (weather) {
      case 'cloudy':
        this.clouds(graphics, now, width, height);
        return;
      case 'rain':
        graphics.fillStyle(STORM_TINT, 0.14).fillRect(0, 0, width, height);
        this.rain(graphics, now, width, height, RAIN_DROPS, 0.75);
        return;
      case 'storm':
        graphics.fillStyle(STORM_TINT, 0.28).fillRect(0, 0, width, height);
        this.rain(graphics, now, width, height, STORM_DROPS, 0.7);
        if (!this.still && now % FLASH_EVERY < FLASH_MILLISECONDS) {
          graphics.fillStyle(FLASH_COLOUR, 0.35).fillRect(0, 0, width, height);
        }
        return;
      case 'snow':
        this.snow(graphics, now, width, height);
        return;
      case 'fog':
        this.fog(graphics, now, width, height);
        return;
    }
  }

  private rain(
    graphics: Phaser.GameObjects.Graphics,
    time: number,
    width: number,
    height: number,
    drops: number,
    alpha: number,
  ): void {
    graphics.lineStyle(2, RAIN_COLOUR, alpha);
    for (let index = 0; index < drops; index += 1) {
      const speed = 0.7 + seeded(index, 1) * 0.5;
      const length = 10 + seeded(index, 2) * 12;
      const y = wrap(seeded(index, 3) * height + time * speed, height + length) - length;
      const x = wrap(seeded(index, 4) * width - y * 0.25, width);
      graphics.lineBetween(x, y, x - length * 0.25, y + length);
    }
  }

  private snow(
    graphics: Phaser.GameObjects.Graphics,
    time: number,
    width: number,
    height: number,
  ): void {
    graphics.fillStyle(SNOW_COLOUR, 0.85);
    for (let index = 0; index < SNOW_FLAKES; index += 1) {
      const speed = 0.04 + seeded(index, 1) * 0.05;
      const y = wrap(seeded(index, 2) * height + time * speed, height);
      const sway = Math.sin(time / 900 + index) * 12;
      const x = wrap(seeded(index, 3) * width + sway, width);
      graphics.fillCircle(x, y, 1.5 + seeded(index, 4) * 2);
    }
  }

  private fog(
    graphics: Phaser.GameObjects.Graphics,
    time: number,
    width: number,
    height: number,
  ): void {
    graphics.fillStyle(FOG_COLOUR, 0.12).fillRect(0, 0, width, height);
    FOG_LAYERS.forEach((layer, index) => {
      this.drift(this.mists[index], layer, WHITE, time, width, height);
    });
  }

  private clouds(
    _graphics: Phaser.GameObjects.Graphics,
    time: number,
    width: number,
    height: number,
  ): void {
    this.drift(this.mists[0], CLOUD_LAYER, CLOUD_COLOUR, time, width, height);
    this.mists[1]?.setVisible(false);
  }
}
