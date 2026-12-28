import { describe, expect, it } from 'vitest';
import { clockText, dateText, durationText } from '../../../src/content/text/timeText.ts';
import { calendarOf } from '../../../src/core/world/calendar.ts';
import {
  CELL_MINUTES,
  FIRST_MORNING,
  MINUTES_PER_DAY,
  TRAVEL_STEPS,
  travelFits,
  travelForCells,
} from '../../../src/core/world/travelTime.ts';

describe('travel time (Mechanics 6.5)', () => {
  it('reads in minutes, hours or days as fits', () => {
    expect(durationText(15)).toBe('15 min');
    expect(durationText(90)).toBe('1 h 30 min');
    expect(durationText(180)).toBe('3 h');
    expect(durationText(MINUTES_PER_DAY)).toBe('1 d');
    expect(durationText(MINUTES_PER_DAY * 2 + 240)).toBe('2 d 4 h');
  });

  it('starts the campaign clock on the first morning', () => {
    expect(clockText(FIRST_MORNING)).toBe('Dia 1 del cicle 1, 08:00');
    expect(clockText(FIRST_MORNING + MINUTES_PER_DAY + 375)).toBe('Dia 2 del cicle 1, 14:15');
  });

  it('takes a quarter of an hour per cell, rounded to a step the master can set', () => {
    expect(CELL_MINUTES).toBe(15);
    expect(travelForCells(1)).toBe(15);
    expect(travelForCells(12)).toBe(180);
    expect(travelForCells(0)).toBe(15);
    expect(TRAVEL_STEPS.every(travelFits)).toBe(true);
    expect(travelFits(20)).toBe(false);
    expect(TRAVEL_STEPS[TRAVEL_STEPS.length - 1]).toBe(60 * MINUTES_PER_DAY);
  });
});

describe('the 30-day cycle (S 19)', () => {
  it('counts days 1 to 30 and starts over, however many cycles go by', () => {
    const day = (days: number) => calendarOf(days * MINUTES_PER_DAY + 8 * 60);
    expect(day(0)).toEqual({ day: 1, cycle: 1 });
    expect(day(29)).toEqual({ day: 30, cycle: 1 });
    expect(day(30)).toEqual({ day: 1, cycle: 2 });
    expect(day(30 * 200 + 11)).toEqual({ day: 12, cycle: 201 });
    expect(clockText(29 * MINUTES_PER_DAY + 23 * 60)).toBe('Dia 30 del cicle 1, 23:00');
  });

  it('writes a game date as the day and its cycle', () => {
    expect(dateText((13 * 30 + 21) * MINUTES_PER_DAY + 9 * 60)).toBe('22 del cicle 14');
  });
});
