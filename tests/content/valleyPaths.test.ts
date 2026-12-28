import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { CELL_MINUTES } from '../../src/core/world/travelTime.ts';

const NEIGHBOURS = 4.5;
const { places, paths } = sampleCampaign();
const joined = (a: string, b: string) =>
  Object.values(paths).some(
    (path) => (path.from === a && path.to === b) || (path.from === b && path.to === a),
  );
const cells = (a: string, b: string) => {
  const one = places[a]?.tile;
  const other = places[b]?.tile;
  return one && other ? Math.hypot(one.x - other.x, one.y - other.y) : Number.POSITIVE_INFINITY;
};

describe('the valley paths (answer 452 A)', () => {
  it('join every two places that stand close together', () => {
    const ids = Object.keys(places);
    const apart = ids.flatMap((a, index) =>
      ids
        .slice(index + 1)
        .filter((b) => cells(a, b) <= NEIGHBOURS && !joined(a, b))
        .map((b) => `${a} – ${b}`),
    );
    expect(apart).toEqual([]);
  });

  it('take about the time their length asks for', () => {
    for (const path of Object.values(paths)) {
      const length = cells(path.from, path.to) * CELL_MINUTES;
      expect(path.minutes, path.id).toBeGreaterThanOrEqual(length * 0.6);
      expect(path.minutes, path.id).toBeLessThanOrEqual(length * 1.4);
    }
  });
});
