import type { FrameMark } from './look.ts';

export type Point = readonly [number, number];

function ring(count: number, at: (turn: number) => Point): Point[] {
  return Array.from({ length: count }, (_, index) => at((index / count) * Math.PI * 2));
}

function arc(centre: Point, radius: number, from: number, to: number, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = ((from + ((to - from) * index) / steps) * Math.PI) / 180;
    return [centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius] as const;
  });
}

function sides(width: (y: number) => number, steps: number): Point[] {
  const right = Array.from({ length: steps + 1 }, (_, index): Point => {
    const y = -1 + (2 * index) / steps;
    return [width(y), y];
  });
  const left = [...right].reverse().map(([x, y]): Point => [-x, y]);
  return [...right, ...left];
}

function curve(from: Point, control: Point, to: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const a = (1 - t) ** 2;
    const b = 2 * (1 - t) * t;
    const c = t ** 2;
    return [
      a * from[0] + b * control[0] + c * to[0],
      a * from[1] + b * control[1] + c * to[1],
    ] as const;
  });
}

function rounded(half: number, corner: number): Point[] {
  const inner = half - corner;
  return [
    ...arc([inner, inner], corner, 0, 90, 6),
    ...arc([-inner, inner], corner, 90, 180, 6),
    ...arc([-inner, -inner], corner, 180, 270, 6),
    ...arc([inner, -inner], corner, 270, 360, 6),
  ];
}

const SHAPES: Readonly<Record<string, () => Point[]>> = {
  circle: () => ring(40, (turn) => [Math.cos(turn), Math.sin(turn)]),
  square: () => rounded(0.9, 0.22),
  oval: () => ring(40, (turn) => [Math.cos(turn) * 0.8, Math.sin(turn) * 1.08]),
  hexagon: () => ring(6, (turn) => [Math.cos(turn) * 1.05, Math.sin(turn) * 1.05]),
  diamond: () => [
    [0, -1.15],
    [0.95, 0],
    [0, 1.15],
    [-0.95, 0],
  ],
  shield: () => [
    [-0.85, -0.85],
    [0.85, -0.85],
    ...curve([0.85, 0.05], [0.85, 0.75], [0, 1.05], 10),
    ...curve([0, 1.05], [-0.85, 0.75], [-0.85, 0.05], 10),
  ],
  bow: () => [...arc([-0.5, 0], 1.05, -90, 90, 24), [-0.5, 0.75], [-0.5, -0.75]],
  cross: () => {
    const arm = 0.42;
    return [
      [-arm, -1],
      [arm, -1],
      [arm, -arm],
      [1, -arm],
      [1, arm],
      [arm, arm],
      [arm, 1],
      [-arm, 1],
      [-arm, arm],
      [-1, arm],
      [-1, -arm],
      [-arm, -arm],
    ];
  },
  violin: () =>
    sides((y) => {
      const upper = Math.sqrt(Math.max(0, 0.5 ** 2 - (y + 0.5) ** 2));
      const lower = Math.sqrt(Math.max(0, 0.65 ** 2 - (y - 0.35) ** 2));
      const neck = y < -0.85 ? 0.18 : 0;
      return Math.max(upper, lower, neck, y > -0.95 && y < 0.95 ? 0.36 : 0.05);
    }, 40),
  sword: () => [
    [0, -1.1],
    [0.32, -0.75],
    [0.32, 0.25],
    [0.78, 0.25],
    [0.78, 0.48],
    [0.2, 0.48],
    [0.2, 1.05],
    [-0.2, 1.05],
    [-0.2, 0.48],
    [-0.78, 0.48],
    [-0.78, 0.25],
    [-0.32, 0.25],
    [-0.32, -0.75],
  ],
  star: () =>
    ring(10, (turn) => {
      const radius = Math.round((turn / Math.PI) * 5) % 2 === 0 ? 1.12 : 0.6;
      return [Math.sin(turn) * radius, -Math.cos(turn) * radius];
    }),
  moon: () => [...arc([0, 0], 1, 40, 320, 28), ...arc([0.35, 0], 0.766, -57, -303, 22)],
  flame: () =>
    ring(40, (turn) => [
      0.85 * Math.sin(turn) * Math.sin(turn / 2) ** 1.1,
      -Math.cos(turn) * 1.05 + 0.08,
    ]),
  leaf: () => sides((y) => 0.72 * (1 - y * y) ** 0.75, 30),
  heart: () =>
    ring(40, (turn) => [
      (16 * Math.sin(turn) ** 3) / 16,
      -(
        13 * Math.cos(turn) -
        5 * Math.cos(2 * turn) -
        2 * Math.cos(3 * turn) -
        Math.cos(4 * turn)
      ) /
        16 +
        0.06,
    ]),
  gem: () => [
    [-0.45, -0.9],
    [0.45, -0.9],
    [0.98, -0.32],
    [0, 1.05],
    [-0.98, -0.32],
  ],
  crown: () => [
    [-1, -0.75],
    [-0.5, -0.2],
    [0, -1],
    [0.5, -0.2],
    [1, -0.75],
    [0.85, 0.85],
    [-0.85, 0.85],
  ],
  tower: () => [
    [-0.8, -1],
    [-0.45, -1],
    [-0.45, -0.75],
    [-0.15, -0.75],
    [-0.15, -1],
    [0.15, -1],
    [0.15, -0.75],
    [0.45, -0.75],
    [0.45, -1],
    [0.8, -1],
    [0.8, -0.45],
    [0.62, -0.35],
    [0.7, 1],
    [-0.7, 1],
    [-0.62, -0.35],
    [-0.8, -0.45],
  ],
  sun: () =>
    ring(24, (turn) => {
      const radius = Math.round((turn / Math.PI) * 12) % 2 === 0 ? 1.12 : 0.78;
      return [Math.sin(turn) * radius, -Math.cos(turn) * radius];
    }),
  hourglass: () => [
    [-0.8, -1],
    [0.8, -1],
    [0.8, -0.8],
    [0.2, 0],
    [0.8, 0.8],
    [0.8, 1],
    [-0.8, 1],
    [-0.8, 0.8],
    [-0.2, 0],
    [-0.8, -0.8],
  ],
  eye: () => sides((y) => 1.05 * (1 - y * y) ** 0.9, 30).map(([x, y]): Point => [y * 1.1, x * 0.7]),
  skull: () => [
    ...arc([0, -0.15], 0.9, 160, 380, 26),
    [0.55, 0.45],
    [0.5, 1],
    [-0.5, 1],
    [-0.55, 0.45],
  ],
  horns: () => [
    ...curve([-0.25, 0.9], [-1.2, 0.2], [-0.9, -1], 10),
    ...curve([-0.75, -0.45], [-0.45, 0.2], [0, 0.25], 6),
    ...curve([0, 0.25], [0.45, 0.2], [0.75, -0.45], 6),
    ...curve([0.9, -1], [1.2, 0.2], [0.25, 0.9], 10),
  ],
  web: () =>
    ring(16, (turn) => {
      const radius = Math.round((turn / Math.PI) * 8) % 2 === 0 ? 1.08 : 0.9;
      return [Math.sin(turn) * radius, -Math.cos(turn) * radius];
    }),
};

export function isTokenShape(style: string): boolean {
  return style in SHAPES;
}

export function tokenShape(icon: string): Point[] {
  return (SHAPES[icon] ?? SHAPES.circle ?? (() => []))();
}

const FRAME_POINTS = 36;

function evenly(outline: readonly Point[], count: number): Point[] {
  const edges = outline.map((point, index) => {
    const next = outline[(index + 1) % outline.length] ?? point;
    return { from: point, to: next, length: Math.hypot(next[0] - point[0], next[1] - point[1]) };
  });
  const total = edges.reduce((sum, edge) => sum + edge.length, 0);
  const points: Point[] = [];
  let edge = 0;
  let walked = 0;
  for (let index = 0; index < count; index += 1) {
    const at = (index / count) * total;
    while (edge < edges.length - 1 && walked + (edges[edge]?.length ?? 0) < at) {
      walked += edges[edge]?.length ?? 0;
      edge += 1;
    }
    const current = edges[edge];
    if (!current) {
      break;
    }
    const share = current.length === 0 ? 0 : (at - walked) / current.length;
    points.push([
      current.from[0] + (current.to[0] - current.from[0]) * share,
      current.from[1] + (current.to[1] - current.from[1]) * share,
    ]);
  }
  return points;
}

export function frameMarkPoints(outline: readonly Point[], mark: FrameMark): Point[] {
  return (mark.kind === 'ring' ? outline : evenly(outline, FRAME_POINTS))
    .filter((_, index) => mark.kind === 'ring' || index % mark.every === 0)
    .map(([x, y]): Point => [x * mark.scale, y * mark.scale]);
}

export function starPoints(x: number, y: number, size: number): Point[] {
  return Array.from({ length: 8 }, (_, index): Point => {
    const angle = (index * Math.PI) / 4 - Math.PI / 2;
    const reach = index % 2 === 0 ? size * 2.2 : size * 0.7;
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
  });
}

export function spikeOf(point: Point, length: number): readonly [Point, Point, Point] {
  const [x, y] = point;
  const reach = Math.hypot(x, y) || 1;
  const out: Point = [x + (x / reach) * length, y + (y / reach) * length];
  const side: Point = [(-y / reach) * length * 0.35, (x / reach) * length * 0.35];
  return [[x + side[0], y + side[1]], out, [x - side[0], y - side[1]]];
}
