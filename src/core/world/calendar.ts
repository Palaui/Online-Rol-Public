import { MINUTES_PER_DAY } from './travelTime.ts';

export const CYCLE_DAYS = 30;

interface CalendarDay {
  readonly day: number;
  readonly cycle: number;
}

export function calendarOf(time: number): CalendarDay {
  const days = Math.floor(Math.max(0, time) / MINUTES_PER_DAY);
  return { day: (days % CYCLE_DAYS) + 1, cycle: Math.floor(days / CYCLE_DAYS) + 1 };
}
