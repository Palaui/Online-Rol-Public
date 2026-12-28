import { describe, expect, it } from 'vitest';
import { HOME_ROOMS, ROOM_LEVELS } from '../../src/core/home/homeLevels.ts';
import { doesText } from '../../src/ui/homeBook.ts';

describe('the house book', () => {
  it('says what every level of every room does', () => {
    for (const room of HOME_ROOMS) {
      for (let level = 1; level <= ROOM_LEVELS[room]; level++) {
        expect([room, level, doesText(room, level) !== '']).toEqual([room, level, true]);
      }
    }
  });
});
