import { describe, expect, it } from 'vitest';
import { riverFlow } from '../../../src/core/world/rivers.ts';
import { worldFromText } from '../../../src/core/world/worldMap.ts';

const rows = Array.from({ length: 16 }, (_, y) =>
  Array.from({ length: 16 }, (__, x) =>
    y === 15 ? '~' : x >= 6 && x <= 7 && y === 6 ? 'o' : '.',
  ).join(''),
);

describe('river flow (ArtAndAudio 1.4d)', () => {
  it('grows along a river, takes in the rivers that join it and carries a lake on', () => {
    const world = worldFromText({
      name: 'Cabal',
      rows,
      rivers: [
        [
          [6, 1],
          [6, 2],
          [6, 3],
          [6, 4],
          [6, 5],
          [6, 6],
        ],
        [
          [7, 6],
          [8, 7],
          [8, 8],
          [8, 9],
          [8, 10],
          [8, 11],
          [8, 12],
          [8, 13],
          [8, 14],
          [8, 15],
        ],
        [
          [12, 9],
          [11, 9],
          [10, 9],
          [9, 9],
          [8, 9],
        ],
      ],
    });
    const [feeder, outflow, torrent] = world.rivers;
    expect(feeder && riverFlow(world, feeder)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(torrent && riverFlow(world, torrent)).toEqual([1, 2, 3, 4, 5]);
    const below = outflow ? riverFlow(world, outflow) : [];
    expect(below[0]).toBe(7);
    expect(below[2]).toBe(9);
    expect(below[3]).toBe(15);
  });
});
