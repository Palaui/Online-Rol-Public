import { describe, expect, it } from 'vitest';
import { liveDistance, staleIdentifiers } from '../../src/game/touchSpots.ts';

const canvas = {} as EventTarget;
const overlay = {} as EventTarget;
const touch = (identifier: number, target: EventTarget, clientX: number, clientY: number) => ({
  identifier,
  target,
  clientX,
  clientY,
});

describe('map gestures (a stuck finger zoomed the map with one finger)', () => {
  it('pinches only with two fingers that are touching the map now', () => {
    expect(liveDistance([touch(1, canvas, 0, 0)], canvas)).toBeNull();
    expect(liveDistance([touch(1, canvas, 0, 0), touch(2, overlay, 30, 40)], canvas)).toBeNull();
    expect(liveDistance([touch(1, canvas, 0, 0), touch(2, canvas, 30, 40)], canvas)).toBe(50);
  });

  it('finds the pointers still marked down whose finger has gone', () => {
    const down = [{ identifier: 1 }, { identifier: 2 }];
    expect(staleIdentifiers(down, [touch(2, canvas, 0, 0)])).toEqual([1]);
    expect(staleIdentifiers(down, [])).toEqual([1, 2]);
  });
});
