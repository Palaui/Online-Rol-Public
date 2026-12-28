export type ShoreLine = readonly number[];

const KEY_SCALE = 1000;
const MIN_POINTS = 6;

interface Point {
  readonly x: number;
  readonly y: number;
}

function keyOf(point: Point): string {
  return `${Math.round(point.x * KEY_SCALE)},${Math.round(point.y * KEY_SCALE)}`;
}

function crossing(a: number, b: number, level: number): number {
  return a === b ? 0.5 : (level - a) / (b - a);
}

function segments(
  field: Float32Array,
  width: number,
  height: number,
  level: number,
): [Point, Point][] {
  const at = (x: number, y: number) => field[y * width + x] ?? 0;
  const found: [Point, Point][] = [];
  for (let y = 0; y < height - 1; y += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const a = at(x, y);
      const b = at(x + 1, y);
      const c = at(x + 1, y + 1);
      const d = at(x, y + 1);
      const index =
        (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
      if (index === 0 || index === 15) {
        continue;
      }
      const top = { x: x + crossing(a, b, level), y };
      const right = { x: x + 1, y: y + crossing(b, c, level) };
      const bottom = { x: x + crossing(d, c, level), y: y + 1 };
      const left = { x, y: y + crossing(a, d, level) };
      const pairs: Record<number, [Point, Point][]> = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[top, right]],
        5: [
          [left, top],
          [bottom, right],
        ],
        6: [[top, bottom]],
        7: [[left, top]],
        8: [[left, top]],
        9: [[top, bottom]],
        10: [
          [left, bottom],
          [top, right],
        ],
        11: [[top, right]],
        12: [[left, right]],
        13: [[bottom, right]],
        14: [[left, bottom]],
      };
      found.push(...(pairs[index] ?? []));
    }
  }
  return found;
}

function joined(pieces: [Point, Point][]): Point[][] {
  const ends = new Map<string, number[]>();
  pieces.forEach(([a, b], index) => {
    for (const point of [a, b]) {
      const key = keyOf(point);
      ends.set(key, [...(ends.get(key) ?? []), index]);
    }
  });
  const used = new Set<number>();
  const lines: Point[][] = [];
  const follow = (line: Point[]) => {
    for (;;) {
      const tail = line.at(-1);
      const next = tail && (ends.get(keyOf(tail)) ?? []).find((index) => !used.has(index));
      if (next === undefined || !tail) {
        return;
      }
      used.add(next);
      const [a, b] = pieces[next] ?? [tail, tail];
      line.push(keyOf(a) === keyOf(tail) ? b : a);
    }
  };
  pieces.forEach(([a, b], index) => {
    if (used.has(index)) {
      return;
    }
    used.add(index);
    const forward = [a, b];
    follow(forward);
    const backward = [a];
    follow(backward);
    lines.push([...backward.slice(1).reverse(), ...forward]);
  });
  return lines;
}

function smoothed(line: readonly Point[]): Point[] {
  let points = [...line];
  for (let round = 0; round < 2; round += 1) {
    const next: Point[] = points.slice(0, 1);
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      if (a && b) {
        next.push(
          { x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 },
          { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 },
        );
      }
    }
    const last = points.at(-1);
    points = last ? [...next, last] : next;
  }
  return points;
}

export function shoreLines(
  field: Float32Array,
  width: number,
  height: number,
  level: number,
  perCell: number,
): ShoreLine[] {
  return joined(segments(field, width, height, level))
    .filter((line) => line.length >= MIN_POINTS)
    .map((line) =>
      smoothed(line).flatMap((point) => [
        Math.round(((point.x + 0.5) / perCell) * KEY_SCALE) / KEY_SCALE,
        Math.round(((point.y + 0.5) / perCell) * KEY_SCALE) / KEY_SCALE,
      ]),
    );
}
