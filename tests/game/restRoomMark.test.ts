import { describe, expect, it } from 'vitest';
import { restRoomMark } from '../../src/game/map/restRoomPainter.ts';

describe('the rest room is marked on the map (answer 750)', () => {
  it('frames the room, lights a fire in its middle and names it at its bottom, clear of the top bar', () => {
    const mark = restRoomMark(
      { x: 31, y: 1, width: 6, height: 3 },
      { size: 40, left: 10, top: 20 },
    );
    expect(mark.frame).toEqual({ x: 1250, y: 60, width: 240, height: 120 });
    expect(mark.fire).toEqual({ x: 1370, y: 120 });
    expect(mark.label.x).toBe(1370);
    expect(mark.label.y).toBeGreaterThan(mark.fire.y);
    expect(mark.label.y).toBeLessThan(180);
  });
});
