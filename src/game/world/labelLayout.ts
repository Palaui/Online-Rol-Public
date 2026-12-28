interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface LabelAsk {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly mark: number;
  readonly above?: number;
}

interface LabelPlace {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly origin: readonly [number, number];
}

const GAP = 0.15;

function overlaps(one: Box, other: Box): boolean {
  return (
    one.left < other.left + other.width &&
    other.left < one.left + one.width &&
    one.top < other.top + other.height &&
    other.top < one.top + one.height
  );
}

function boxOf(x: number, y: number, origin: readonly [number, number], ask: LabelAsk): Box {
  return {
    left: x - origin[0] * ask.width,
    top: y - origin[1] * ask.height,
    width: ask.width,
    height: ask.height,
  };
}

function candidates(ask: LabelAsk): LabelPlace[] {
  const half = ask.mark / 2;
  const gap = ask.mark * GAP;
  return [
    { id: ask.id, x: ask.x, y: ask.y + half + gap, origin: [0.5, 0] },
    { id: ask.id, x: ask.x, y: ask.y - half - gap, origin: [0.5, 1] },
    { id: ask.id, x: ask.x + half + gap, y: ask.y, origin: [0, 0.5] },
    { id: ask.id, x: ask.x - half - gap, y: ask.y, origin: [1, 0.5] },
    { id: ask.id, x: ask.x + half, y: ask.y + half + gap, origin: [0, 0] },
    { id: ask.id, x: ask.x - half, y: ask.y + half + gap, origin: [1, 0] },
    { id: ask.id, x: ask.x + half, y: ask.y - half - gap, origin: [0, 1] },
    { id: ask.id, x: ask.x - half, y: ask.y - half - gap, origin: [1, 1] },
  ];
}

function inside(box: Box, bounds: Box | undefined): boolean {
  return (
    !bounds ||
    (box.left >= bounds.left &&
      box.top >= bounds.top &&
      box.left + box.width <= bounds.left + bounds.width &&
      box.top + box.height <= bounds.top + bounds.height)
  );
}

export function layOutLabels(asks: readonly LabelAsk[], bounds?: Box): LabelPlace[] {
  const marks: Box[] = asks.map((ask) => {
    const above = Math.max(ask.mark / 2, ask.above ?? 0);
    return {
      left: ask.x - ask.mark / 2,
      top: ask.y - above,
      width: ask.mark,
      height: above + ask.mark / 2,
    };
  });
  const taken: Box[] = [];
  const placed: LabelPlace[] = [];
  for (const ask of asks) {
    const free = candidates(ask).filter((candidate) => {
      const box = boxOf(candidate.x, candidate.y, candidate.origin, ask);
      return (
        !taken.some((other) => overlaps(box, other)) && !marks.some((mark) => overlaps(box, mark))
      );
    });
    const spot =
      free.find((candidate) =>
        inside(boxOf(candidate.x, candidate.y, candidate.origin, ask), bounds),
      ) ?? free[0];
    if (spot) {
      taken.push(boxOf(spot.x, spot.y, spot.origin, ask));
      placed.push(spot);
    }
  }
  return placed;
}
