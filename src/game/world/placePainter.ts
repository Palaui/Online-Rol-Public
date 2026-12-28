import type Phaser from 'phaser';
import type { PlaceMark } from '../../core/quests/quests.ts';
import { isStop, type Place, type PlaceSign } from '../../core/world/places.ts';
import { paintQuestMark, paintReadyMark, paintTargetMark } from '../questMarkPainter.ts';
import {
  paintDoneMark,
  paintFindsMark,
  paintNewRing,
  paintPlaceSign,
} from './placeBadgePainter.ts';
import { placeGlyph } from './placeGlyphs.ts';

const INK = 0x2a2420;
const HALO = 0xfbf6ea;
const GOLD = 0xf6d77a;
const GLYPH_SHARE = 0.78;
const BASE_DROP = 0.42;
const HALO_WIDTH = 0.16;
const INK_WIDTH = 0.045;
const BEND = 0.18;

interface Point {
  readonly x: number;
  readonly y: number;
}

export function pathCurve(from: Point, to: Point): { control: Point; middle: Point } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const control = { x: (from.x + to.x) / 2 - dy * BEND, y: (from.y + to.y) / 2 + dx * BEND };
  const middle = {
    x: 0.25 * from.x + 0.5 * control.x + 0.25 * to.x,
    y: 0.25 * from.y + 0.5 * control.y + 0.25 * to.y,
  };
  return { control, middle };
}

function trace(graphics: Phaser.GameObjects.Graphics, points: readonly Point[]) {
  const [first, ...rest] = points;
  if (!first) {
    return;
  }
  graphics.beginPath();
  graphics.moveTo(first.x, first.y);
  for (const point of rest) {
    graphics.lineTo(point.x, point.y);
  }
  graphics.closePath();
}

const SIDE_SILVER = 0xd5dae2;
const PIN_RISE = 0.82;
const PIN_RADIUS = 0.42;
const PIN_GLYPH = 0.52;
const PIN_FACE = 0xf3ead2;
const PIN_GHOST = 0xb9b3a4;
const PIN_UNKNOWN = 0.65;
const STOP_RING = 0x8a6a44;
const STOP_FACE = 0xe6d6b4;
const RING_SHARE = 1.12;
const PIN_BADGE_ROOM = 0.2;
const STOP_RING_SHARE = 1.07;

export function pinTop(size: number): number {
  return size * (PIN_RISE + PIN_RADIUS * RING_SHARE + PIN_BADGE_ROOM);
}

export function pinHead(
  centre: Point,
  size: number,
  discovered: boolean,
): { readonly x: number; readonly y: number; readonly radius: number } {
  const shrink = discovered ? 1 : PIN_UNKNOWN;
  return {
    x: centre.x,
    y: centre.y - size * PIN_RISE * shrink,
    radius: size * PIN_RADIUS * shrink,
  };
}

export interface PlaceBadges {
  readonly completed: boolean;
  readonly unexplored: boolean;
  readonly finds: number;
  readonly sign: PlaceSign | null;
}

export function paintPlace(
  graphics: Phaser.GameObjects.Graphics,
  place: Place,
  centre: Point,
  size: number,
  chosen: boolean,
  mark: PlaceMark | null = null,
  pinned = false,
  badges: PlaceBadges | null = null,
): void {
  const shrink = pinned && !place.discovered ? PIN_UNKNOWN : 1;
  const head = pinHead(centre, size, place.discovered);
  const pin = pinned ? head : centre;
  const scale = size * GLYPH_SHARE * (pinned ? PIN_GLYPH * shrink : 1);
  const base = pin.y + scale * BASE_DROP;
  if (pinned) {
    const { radius } = head;
    graphics.fillStyle(INK, 0.28);
    graphics.fillEllipse(centre.x, centre.y + size * 0.05, size * 0.5, size * 0.18);
    graphics.fillStyle(INK, 1);
    graphics.fillTriangle(
      pin.x - radius * 0.42,
      pin.y + radius * 0.75,
      pin.x + radius * 0.42,
      pin.y + radius * 0.75,
      centre.x,
      centre.y,
    );
    const stop = isStop(place);
    graphics.fillStyle(stop ? STOP_RING : INK, 1);
    graphics.fillCircle(pin.x, pin.y, radius * (stop ? STOP_RING_SHARE : RING_SHARE));
    graphics.fillStyle(place.discovered ? (stop ? STOP_FACE : PIN_FACE) : PIN_GHOST, 1);
    graphics.fillCircle(pin.x, pin.y, radius);
  }
  const shapes = placeGlyph(place.kind).map((shape) => ({
    ...shape,
    points: shape.points.map((point) => ({
      x: pin.x + point.x * scale,
      y: base + point.y * scale,
    })),
  }));
  if (chosen) {
    graphics.lineStyle(Math.max(2, size * 0.12), GOLD, 1);
    graphics.strokeCircle(centre.x, centre.y, size * 0.95);
  }
  if (!pinned) {
    graphics.lineStyle(scale * HALO_WIDTH, HALO, 1);
    for (const shape of shapes) {
      trace(graphics, shape.points);
      graphics.strokePath();
    }
  }
  graphics.lineStyle(Math.max(1, scale * INK_WIDTH), INK, 1);
  for (const shape of shapes) {
    graphics.fillStyle(shape.fill, 1);
    trace(graphics, shape.points);
    graphics.fillPath();
    if (shape.outlined) {
      graphics.strokePath();
    }
  }
  if (badges?.unexplored) {
    paintNewRing(graphics, pin.x, pin.y, size * 0.62);
  }
  if (badges?.completed) {
    paintDoneMark(graphics, pin.x - size * 0.55, pin.y + size * 0.05, size * 0.22);
  }
  if (badges && badges.finds > 0) {
    paintFindsMark(graphics, pin.x - size * 0.55, pin.y - size * 0.55, size * 0.24);
  }
  if (badges?.sign) {
    paintPlaceSign(graphics, pin.x, pin.y + size * 1.02, size * 0.2, badges.sign);
  }
  const markX = pin.x + size * 0.55;
  const markY = pin.y - size * 0.55;
  if (mark === 'ready') {
    paintReadyMark(graphics, markX, markY, size * 0.28);
  } else if (mark === 'main') {
    paintQuestMark(graphics, markX, markY, size * 0.28);
  } else if (mark === 'side') {
    paintQuestMark(graphics, markX, markY, size * 0.22, SIDE_SILVER);
  } else if (mark === 'target') {
    paintTargetMark(graphics, markX, markY, size * 0.24);
  }
}
