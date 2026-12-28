import { hash } from '../../core/noise.ts';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type Loop = readonly Point[];

const SMOOTHING = 3;
const STEP = 0.25;
const WAVE = 0.6;

const keyOf = (point: Point) => `${point.x},${point.y}`;

export function outlineLoops(
  isWater: (x: number, y: number) => boolean,
  width: number,
  height: number,
): Loop[] {
  const edges = new Map<string, Point[]>();
  const add = (from: Point, to: Point) => {
    const list = edges.get(keyOf(from)) ?? [];
    list.push(to);
    edges.set(keyOf(from), list);
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isWater(x, y)) {
        continue;
      }
      if (!isWater(x, y - 1)) {
        add({ x: x + 1, y }, { x, y });
      }
      if (!isWater(x + 1, y)) {
        add({ x: x + 1, y: y + 1 }, { x: x + 1, y });
      }
      if (!isWater(x, y + 1)) {
        add({ x, y: y + 1 }, { x: x + 1, y: y + 1 });
      }
      if (!isWater(x - 1, y)) {
        add({ x, y }, { x, y: y + 1 });
      }
    }
  }
  const loops: Loop[] = [];
  for (const [startKey, targets] of edges) {
    while (targets.length > 0) {
      const [sx, sy] = startKey.split(',').map(Number);
      const start = { x: sx ?? 0, y: sy ?? 0 };
      const loop: Point[] = [start];
      let next = targets.pop();
      while (next && keyOf(next) !== startKey) {
        loop.push(next);
        next = edges.get(keyOf(next))?.pop();
      }
      if (loop.length >= 3) {
        loops.push(loop);
      }
    }
  }
  return loops;
}

export function signedArea(loop: Loop): number {
  let area = 0;
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index];
    const b = loop[(index + 1) % loop.length];
    if (a && b) {
      area += a.x * b.y - b.x * a.y;
    }
  }
  return area / 2;
}

function chaikin(loop: Loop): Loop {
  const out: Point[] = [];
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index];
    const b = loop[(index + 1) % loop.length];
    if (!a || !b) {
      continue;
    }
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
  }
  return out;
}

function resample(loop: Loop): Loop {
  const out: Point[] = [];
  let carry = 0;
  for (let index = 0; index < loop.length; index += 1) {
    const a = loop[index];
    const b = loop[(index + 1) % loop.length];
    if (!a || !b) {
      continue;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    let at = carry;
    while (at < length) {
      const share = at / length;
      out.push({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share });
      at += STEP;
    }
    carry = at - length;
  }
  return out.length >= 3 ? out : loop;
}

function awayFromWater(loop: Loop, index: number): Point {
  const before = loop[(index - 1 + loop.length) % loop.length];
  const after = loop[(index + 1) % loop.length];
  if (!before || !after) {
    return { x: 0, y: 0 };
  }
  const dx = after.x - before.x;
  const dy = after.y - before.y;
  const length = Math.hypot(dx, dy) || 1;
  return { x: -dy / length, y: dx / length };
}

export function shoreLoop(loop: Loop, wobble: number): Loop {
  let smooth = loop;
  for (let pass = 0; pass < SMOOTHING; pass += 1) {
    smooth = chaikin(smooth);
  }
  const even = resample(smooth);
  if (wobble === 0) {
    return even;
  }
  return even.map((point, index) => {
    const normal = awayFromWater(even, index);
    const wave = Math.sin(
      ((index * STEP) / WAVE) * Math.PI * 2 +
        hash(Math.round(point.x), Math.round(point.y), 380) * 6,
    );
    const jitter = hash(Math.round(point.x * 8), Math.round(point.y * 8), 381) - 0.5;
    const push = wobble * (wave * 0.6 + jitter * 0.8);
    return { x: point.x + normal.x * push, y: point.y + normal.y * push };
  });
}

export function grown(loop: Loop, distance: number): Loop {
  return loop.map((point, index) => {
    const normal = awayFromWater(loop, index);
    return { x: point.x + normal.x * distance, y: point.y + normal.y * distance };
  });
}
