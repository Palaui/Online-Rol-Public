import type { PortraitShape } from './portraitShapes.ts';

export type Spot = readonly [number, number];

export interface Paint {
  readonly fill?: string;
  readonly stroke?: string;
  readonly width?: number;
  readonly opacity?: number;
}

export const INK = '#1a1612';

const LINE = 0.035;

export const STEEL = '#9aa3ad';

export const GOLD = '#e0b23c';

export const BONE = '#ece6d6';

export const WOLF_FUR = '#8a8f99';

export const WOLF_DARK = '#6c717b';

export const WOLF_PALE = '#d8d4cc';

export const WOLF_AMBER = '#f2c14e';

export const MERCHANT_FELT = '#6b4a2e';

export const GHOST_GLOW = '#bfe6f2';

export const GHOST_WHITE = '#f4fbff';

export const MERCHANT_BAND = '#b8402f';

export const circle = (x: number, y: number, r: number, paint: Paint): PortraitShape => ({
  kind: 'circle',
  x,
  y,
  r,
  ...paint,
});

export const ellipse = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  paint: Paint,
): PortraitShape => ({
  kind: 'ellipse',
  x,
  y,
  rx,
  ry,
  ...paint,
});

export const poly = (points: readonly Spot[], paint: Paint, closed = true): PortraitShape => ({
  kind: 'poly',
  points,
  closed,
  ...paint,
});

export const inked = (fill: string): Paint => ({ fill, stroke: INK, width: LINE });

export const line = (from: Spot, to: Spot, stroke = INK, width = LINE): PortraitShape =>
  poly([from, to], { stroke, width }, false);

export function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
): Spot[] {
  const steps = 14;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = ((from + ((to - from) * index) / steps) * Math.PI) / 180;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry] as const;
  });
}

export function shade(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) =>
    Math.max(0, Math.min(255, Math.round(((value >> shift) & 255) * (1 + amount))));
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
}
