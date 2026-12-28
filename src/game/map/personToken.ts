import type Phaser from 'phaser';
import type { Portrait } from '../../core/character/portrait.ts';
import { portraitShapes } from '../../core/character/portraitShapes.ts';
import { CHOSEN_COLOR } from './palette.ts';
import { paintPortrait } from './portraitPainter.ts';

const INK = 0x1a1612;
const PARCHMENT = 0xe9dcc0;
const SHADOW = 0x000000;
const RIM = 0.44;
const RING = 0.39;
const INSIDE = 0.32;
const FACE_SHARE = 1.02;

interface TokenSpot {
  readonly px: number;
  readonly py: number;
  readonly size: number;
}

export function paintPersonToken(
  graphics: Phaser.GameObjects.Graphics,
  spot: TokenSpot,
  portrait: Portrait,
  ring: number,
  chosen: boolean,
): void {
  const { px, py, size } = spot;
  const cx = px + size * 0.5;
  const cy = py + size * 0.5;
  graphics.fillStyle(SHADOW, 0.3);
  graphics.fillEllipse(cx + size * 0.04, cy + size * 0.08, size * RIM * 2, size * RIM * 1.8);
  graphics.fillStyle(INK, 1);
  graphics.fillCircle(cx, cy, size * RIM);
  graphics.fillStyle(ring, 1);
  graphics.fillCircle(cx, cy, size * RING);
  graphics.fillStyle(PARCHMENT, 1);
  graphics.fillCircle(cx, cy, size * INSIDE);
  paintPortrait(graphics, portraitShapes(portrait), cx, cy, size * INSIDE * FACE_SHARE);
  graphics.lineStyle(Math.max(1, size * 0.03), INK, 1);
  graphics.strokeCircle(cx, cy, size * INSIDE);
  if (chosen) {
    graphics.lineStyle(Math.max(2, size * 0.07), CHOSEN_COLOR, 1);
    graphics.strokeCircle(cx, cy, size * (RIM + 0.04));
  }
}

const POST = 0x5a3b22;
const PLANK = 0x8a5f36;
const PAPER = 0xf1e6c8;
const PIN = 0xc0392b;

export function paintBoardToken(
  graphics: Phaser.GameObjects.Graphics,
  spot: TokenSpot,
  chosen: boolean,
): void {
  const { px, py, size } = spot;
  const unit = size / 20;
  graphics.fillStyle(SHADOW, 0.3);
  graphics.fillEllipse(px + size * 0.54, py + size * 0.9, size * 0.8, size * 0.18);
  graphics.fillStyle(POST, 1);
  graphics.fillRect(px + unit * 4, py + unit * 11, unit * 2, unit * 8);
  graphics.fillRect(px + unit * 14, py + unit * 11, unit * 2, unit * 8);
  graphics.fillStyle(INK, 1);
  graphics.fillRect(px + unit * 1.5, py + unit * 2.5, unit * 17, unit * 11);
  graphics.fillStyle(PLANK, 1);
  graphics.fillRect(px + unit * 2.5, py + unit * 3.5, unit * 15, unit * 9);
  const notes: readonly (readonly [number, number, number, number])[] = [
    [3.5, 4.5, 4.5, 5],
    [9, 4, 3.5, 4],
    [13.5, 5, 3, 4.5],
    [8.5, 8.5, 4.5, 3.5],
  ];
  for (const [x, y, w, h] of notes) {
    graphics.fillStyle(PAPER, 1);
    graphics.fillRect(px + unit * x, py + unit * y, unit * w, unit * h);
    graphics.fillStyle(PIN, 1);
    graphics.fillCircle(px + unit * (x + w / 2), py + unit * (y + 0.6), Math.max(1, unit * 0.5));
  }
  if (chosen) {
    graphics.lineStyle(Math.max(2, size * 0.07), CHOSEN_COLOR, 1);
    graphics.strokeRect(px + unit * 0.5, py + unit * 1.5, unit * 19, unit * 13);
  }
}
