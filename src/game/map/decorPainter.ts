import type Phaser from 'phaser';
import type { MapStyle, Tile } from '../../core/map/battleMap.ts';
import { hash } from '../../core/noise.ts';

type Decor = 'flowers' | 'mushroom' | 'leaves' | 'bones' | 'pebbles' | 'crack' | 'cactus' | 'glow';

const DECOR: Readonly<Record<MapStyle, readonly Decor[]>> = {
  plains: ['flowers', 'flowers', 'pebbles'],
  forest: ['mushroom', 'leaves', 'flowers'],
  rocks: ['pebbles', 'flowers', 'crack'],
  desert: ['cactus', 'bones', 'pebbles'],
  snow: ['pebbles', 'crack'],
  swamp: ['mushroom', 'leaves'],
  cave: ['bones', 'glow', 'pebbles'],
  mine: ['pebbles', 'crack', 'bones'],
  dungeon: ['bones', 'crack', 'pebbles'],
  castle: ['crack', 'pebbles'],
  town: ['pebbles', 'flowers'],
};

const TORCH_STYLES: readonly MapStyle[] = ['mine', 'dungeon', 'castle'];
const DECOR_SHARE = 0.16;
const TORCH_SHARE = 0.2;
const DECOR_UNIT = 0.09;
const PETALS = [0xf4f1e8, 0xf2cf4a, 0xe98bb0, 0xa9b8f0] as const;
const FLOWER_HEART = 0xf2b53a;
const CAP = 0xc8432f;
const STEM = 0xeee3c8;
const LEAF = [0xc9772e, 0xa8562a, 0xd7a13a] as const;
const BONE = 0xe8e0c8;
const CACTUS = 0x5f9a4a;
const GLOW = 0x8fe3d0;
const CRACK = 0x000000;
const PEBBLE = 0x8d877c;
const TORCH_WOOD = 0x6b4526;
const FLAME = 0xf6a531;
const FLAME_CORE = 0xfff0a8;

export function decorAt(style: MapStyle, tile: Tile): Decor | null {
  const roll = (salt: number) => hash(tile.x, tile.y, salt);
  if (roll(250) > DECOR_SHARE) {
    return null;
  }
  const choices = DECOR[style];
  return choices[Math.floor(roll(251) * choices.length)] ?? 'pebbles';
}

export function paintDecor(
  graphics: Phaser.GameObjects.Graphics,
  style: MapStyle,
  tile: Tile,
  px: number,
  py: number,
  size: number,
) {
  const roll = (salt: number) => hash(tile.x, tile.y, salt);
  const decor = decorAt(style, tile);
  if (!decor) {
    return;
  }
  const cx = px + size * (0.25 + roll(252) * 0.5);
  const cy = py + size * (0.3 + roll(253) * 0.45);
  const unit = size * DECOR_UNIT;
  switch (decor) {
    case 'flowers':
      for (let flower = 0; flower < 3; flower += 1) {
        const fx = cx + (roll(254 + flower) - 0.5) * size * 0.35;
        const fy = cy + (roll(257 + flower) - 0.5) * size * 0.3;
        graphics.fillStyle(PETALS[Math.floor(roll(260 + flower) * PETALS.length)] ?? PETALS[0], 1);
        for (let petal = 0; petal < 4; petal += 1) {
          const angle = (petal * Math.PI) / 2;
          graphics.fillCircle(
            fx + Math.cos(angle) * unit * 0.6,
            fy + Math.sin(angle) * unit * 0.6,
            unit * 0.55,
          );
        }
        graphics.fillStyle(FLOWER_HEART, 1);
        graphics.fillCircle(fx, fy, unit * 0.4);
      }
      return;
    case 'mushroom':
      graphics.fillStyle(STEM, 1);
      graphics.fillRect(cx - unit * 0.4, cy - unit * 0.2, unit * 0.8, unit * 1.4);
      graphics.fillStyle(CAP, 1);
      graphics.fillEllipse(cx, cy - unit * 0.3, unit * 2.4, unit * 1.4);
      graphics.fillStyle(STEM, 1);
      graphics.fillCircle(cx - unit * 0.4, cy - unit * 0.5, unit * 0.25);
      graphics.fillCircle(cx + unit * 0.5, cy - unit * 0.3, unit * 0.2);
      return;
    case 'leaves':
      for (let leaf = 0; leaf < 4; leaf += 1) {
        graphics.fillStyle(LEAF[leaf % LEAF.length] ?? LEAF[0], 0.9);
        graphics.fillEllipse(
          cx + (roll(264 + leaf) - 0.5) * size * 0.4,
          cy + (roll(268 + leaf) - 0.5) * size * 0.3,
          unit * 1.6,
          unit * 0.9,
        );
      }
      return;
    case 'bones':
      graphics.lineStyle(Math.max(1, unit * 0.6), BONE, 1);
      graphics.lineBetween(cx - unit * 1.6, cy - unit * 0.6, cx + unit * 1.6, cy + unit * 0.6);
      graphics.fillStyle(BONE, 1);
      for (const end of [-1, 1]) {
        graphics.fillCircle(cx + end * unit * 1.6, cy + end * unit * 0.6 - unit * 0.3, unit * 0.45);
        graphics.fillCircle(cx + end * unit * 1.6, cy + end * unit * 0.6 + unit * 0.3, unit * 0.45);
      }
      graphics.fillCircle(cx + unit * 2.2, cy - unit * 1.2, unit * 0.9);
      return;
    case 'pebbles':
      graphics.fillStyle(PEBBLE, 0.9);
      for (let pebble = 0; pebble < 3; pebble += 1) {
        graphics.fillEllipse(
          cx + (roll(272 + pebble) - 0.5) * size * 0.3,
          cy + (roll(275 + pebble) - 0.5) * size * 0.2,
          unit * 1.1,
          unit * 0.75,
        );
      }
      return;
    case 'crack':
      graphics.lineStyle(Math.max(1, unit * 0.35), CRACK, 0.35);
      graphics.lineBetween(cx - unit * 2, cy - unit, cx, cy);
      graphics.lineBetween(cx, cy, cx + unit * 1.5, cy - unit * 0.4);
      graphics.lineBetween(cx, cy, cx + unit * 0.6, cy + unit * 1.4);
      return;
    case 'cactus':
      graphics.fillStyle(CACTUS, 1);
      graphics.fillRoundedRect(cx - unit * 0.6, cy - unit * 2.4, unit * 1.2, unit * 3, unit * 0.6);
      graphics.fillRoundedRect(
        cx - unit * 1.8,
        cy - unit * 1.6,
        unit * 0.9,
        unit * 1.4,
        unit * 0.45,
      );
      graphics.fillRoundedRect(cx + unit * 0.9, cy - unit * 2, unit * 0.9, unit * 1.4, unit * 0.45);
      return;
    case 'glow':
      graphics.fillStyle(GLOW, 0.25);
      graphics.fillCircle(cx, cy, unit * 2.2);
      graphics.fillStyle(GLOW, 1);
      graphics.fillEllipse(cx - unit * 0.6, cy, unit * 1.2, unit * 0.7);
      graphics.fillEllipse(cx + unit * 0.6, cy + unit * 0.3, unit, unit * 0.6);
      return;
  }
}

export function hasTorch(style: MapStyle, tile: Tile): boolean {
  return TORCH_STYLES.includes(style) && hash(tile.x, tile.y, 280) <= TORCH_SHARE;
}

export function paintTorch(
  graphics: Phaser.GameObjects.Graphics,
  style: MapStyle,
  tile: Tile,
  px: number,
  py: number,
  size: number,
  faceTop: number,
) {
  if (!hasTorch(style, tile)) {
    return;
  }
  const cx = px + size * 0.5;
  const cy = faceTop + (py + size - faceTop) * 0.35;
  const unit = size * DECOR_UNIT;
  graphics.fillStyle(FLAME, 0.18);
  graphics.fillCircle(cx, cy - unit, unit * 5);
  graphics.fillStyle(TORCH_WOOD, 1);
  graphics.fillRect(cx - unit * 0.4, cy - unit * 0.5, unit * 0.8, unit * 2.2);
  graphics.fillStyle(FLAME, 1);
  graphics.fillEllipse(cx, cy - unit * 1.1, unit * 1.4, unit * 2);
  graphics.fillStyle(FLAME_CORE, 1);
  graphics.fillEllipse(cx, cy - unit * 0.8, unit * 0.6, unit);
}
