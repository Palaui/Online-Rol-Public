interface TouchSpot {
  readonly identifier: number;
  readonly target: EventTarget | null;
  readonly clientX: number;
  readonly clientY: number;
}

export function touchesOf(event: unknown): TouchSpot[] | null {
  const touches = (event as { touches?: ArrayLike<TouchSpot> } | null)?.touches;
  return touches ? Array.from(touches) : null;
}

export function liveDistance(touches: readonly TouchSpot[], canvas: EventTarget): number | null {
  const [first, second] = touches.filter((touch) => touch.target === canvas);
  return first && second
    ? Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)
    : null;
}

export function staleIdentifiers(
  down: readonly { readonly identifier: number }[],
  touches: readonly TouchSpot[],
): number[] {
  const live = new Set(touches.map((touch) => touch.identifier));
  return down.filter((each) => !live.has(each.identifier)).map((each) => each.identifier);
}
