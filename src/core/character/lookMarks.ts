import type { CharacterLook } from './look.ts';
import type { Point } from './lookShapes.ts';

interface EffectMark {
  readonly shape: 'halo' | 'dot' | 'star';
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly alpha: number;
  readonly colour: string | null;
}

type BackdropShape = 'dot' | 'star' | 'square';

interface BackdropPattern {
  readonly shape: BackdropShape;
  readonly colour: string;
  readonly gap: number;
  readonly size: number;
}

interface Backdrop {
  readonly base: string;
  readonly pattern?: BackdropPattern;
  readonly effect?: 'twinkle' | 'embers' | 'snow';
  readonly glint?: string;
}

export interface BackdropMark {
  readonly shape: BackdropShape;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly alpha: number;
  readonly colour: string;
}

export const PARCHMENT = '#e9dcc0';
export const BACKDROP_SHARE = 0.92;
const GLINT = '#ffffff';

const BACKDROPS: Readonly<Record<string, Backdrop>> = {
  night: { base: '#2a3557' },
  wine: { base: '#6e2a35' },
  forest: { base: '#2f5a3a' },
  dots: { base: PARCHMENT, pattern: { shape: 'dot', colour: '#b9a274', gap: 0.32, size: 0.05 } },
  checks: {
    base: PARCHMENT,
    pattern: { shape: 'square', colour: '#d3bf94', gap: 0.3, size: 0.15 },
  },
  stars: {
    base: '#1f2747',
    pattern: { shape: 'star', colour: '#f6d77a', gap: 0.44, size: 0.06 },
  },
  twinkle: { base: '#141a33', effect: 'twinkle', glint: GLINT },
  embers: { base: '#3a1a12', effect: 'embers', glint: '#ffb347' },
  snowfall: { base: '#2c4a66', effect: 'snow', glint: '#f2f8ff' },
};

function backdropOf(look: CharacterLook): Backdrop | null {
  return BACKDROPS[look.background ?? ''] ?? null;
}

export function backdropBase(look: CharacterLook): string {
  return backdropOf(look)?.base ?? PARCHMENT;
}

export function backdropMoves(look: CharacterLook): boolean {
  return backdropOf(look)?.effect !== undefined;
}

function inside(outline: readonly Point[], x: number, y: number): boolean {
  let within = false;
  for (let index = 0, last = outline.length - 1; index < outline.length; last = index++) {
    const [ax, ay] = outline[index] ?? [0, 0];
    const [bx, by] = outline[last] ?? [0, 0];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      within = !within;
    }
  }
  return within;
}

function fits(outline: readonly Point[], x: number, y: number, size: number): boolean {
  const scaled = outline.map(([px, py]): Point => [px * BACKDROP_SHARE, py * BACKDROP_SHARE]);
  const corners: readonly Point[] = [
    [x - size, y - size],
    [x + size, y - size],
    [x - size, y + size],
    [x + size, y + size],
  ];
  return corners.every(([px, py]) => inside(scaled, px, py));
}

function patternMarks(pattern: BackdropPattern): BackdropMark[] {
  const steps = Math.ceil(1.2 / pattern.gap);
  const lines = Array.from({ length: steps * 2 + 1 }, (_, index) => index - steps);
  return lines.flatMap((row) =>
    lines.flatMap((column): BackdropMark[] =>
      pattern.shape === 'square' && (row + column) % 2 !== 0
        ? []
        : [
            {
              shape: pattern.shape,
              x: (column + (pattern.shape === 'square' ? 0 : Math.abs(row % 2) / 2)) * pattern.gap,
              y: row * pattern.gap,
              size: pattern.size,
              alpha: 1,
              colour: pattern.colour,
            },
          ],
    ),
  );
}

const TWINKLES: readonly Point[] = [
  [-0.48, -0.33],
  [0.46, -0.37],
  [-0.15, -0.57],
  [0.18, -0.56],
  [-0.58, 0.06],
  [0.56, 0.09],
  [-0.46, 0.37],
  [0.45, 0.39],
];

function movingMarks(backdrop: Backdrop, phase: number): BackdropMark[] {
  const turn = phase * Math.PI * 2;
  const colour = backdrop.glint ?? GLINT;
  switch (backdrop.effect) {
    case 'twinkle':
      return TWINKLES.map(([x, y], index) => ({
        shape: 'star',
        x,
        y,
        size: 0.06,
        alpha: 0.25 + 0.75 * Math.abs(Math.sin(turn + index * 1.3)),
        colour,
      }));
    case 'embers':
      return [0, 1, 2, 3, 4, 5].map((index) => {
        const rise = (phase + index / 6) % 1;
        return {
          shape: 'dot',
          x: (index % 2 === 0 ? -1 : 1) * (0.55 + Math.sin(index * 2.3 + rise * 3) * 0.12),
          y: 0.75 - rise * 1.5,
          size: 0.07 * (1 - rise * 0.5),
          alpha: 1 - rise,
          colour,
        };
      });
    case 'snow':
      return [0, 1, 2, 3, 4, 5].map((index) => {
        const fall = (phase + index / 6) % 1;
        return {
          shape: 'dot',
          x: Math.cos(index * 1.7) * 0.6 + Math.sin(fall * 6) * 0.08,
          y: -0.8 + fall * 1.6,
          size: 0.05,
          alpha: Math.min(1, (1 - fall) * 2),
          colour,
        };
      });
    default:
      return [];
  }
}

export function backdropMarks(
  look: CharacterLook,
  outline: readonly Point[],
  phase: number | null,
): BackdropMark[] {
  const backdrop = backdropOf(look);
  if (!backdrop) {
    return [];
  }
  const marks =
    phase !== null
      ? movingMarks(backdrop, phase)
      : backdrop.pattern
        ? patternMarks(backdrop.pattern)
        : [];
  return marks.filter((mark) =>
    fits(outline, mark.x, mark.y, mark.shape === 'star' ? mark.size * 2.2 : mark.size),
  );
}

export function isBackdrop(style: string): boolean {
  return style in BACKDROPS;
}

const EMBER_COLOUR = '#ffb347';
const SNOW_COLOUR = '#f2f8ff';

export function effectMarks(effect: string, phase: number): EffectMark[] {
  const turn = phase * Math.PI * 2;
  switch (effect) {
    case 'glow':
      return [
        {
          shape: 'halo',
          x: 0,
          y: 0,
          size: 1.45,
          alpha: 0.16 + 0.12 * Math.sin(turn),
          colour: null,
        },
      ];
    case 'sparkles':
      return [0, 1, 2].map((index) => {
        const angle = turn + (index * Math.PI * 2) / 3;
        return {
          shape: 'star',
          x: Math.cos(angle) * 1.38,
          y: Math.sin(angle) * 1.38,
          size: 0.16 + 0.05 * Math.sin(turn * 3 + index),
          alpha: 0.95,
          colour: null,
        };
      });
    case 'embers':
      return [0, 1, 2, 3, 4].map((index) => {
        const rise = (phase + index / 5) % 1;
        return {
          shape: 'dot',
          x: Math.sin(index * 2.3 + rise * 3) * 0.75,
          y: 0.7 - rise * 1.9,
          size: 0.09 * (1 - rise * 0.5),
          alpha: 1 - rise,
          colour: EMBER_COLOUR,
        };
      });
    case 'snow':
      return [0, 1, 2, 3, 4].map((index) => {
        const fall = (phase + index / 5) % 1;
        return {
          shape: 'dot',
          x: Math.cos(index * 1.7) * 0.95 + Math.sin(fall * 6) * 0.12,
          y: -1.25 + fall * 2.3,
          size: 0.07,
          alpha: Math.min(1, (1 - fall) * 2),
          colour: SNOW_COLOUR,
        };
      });
    default:
      return [];
  }
}
