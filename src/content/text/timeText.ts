import { calendarOf } from '../../core/world/calendar.ts';
import { clockOf, spanOf, twoDigits } from '../../core/world/travelTime.ts';
import { text } from './texts.ts';

export function durationText(minutes: number): string {
  const { days, hours, minutes: rest } = spanOf(minutes);
  if (days > 0) {
    return hours > 0
      ? text('duration_days_hours', { days, hours })
      : text('duration_days', { days });
  }
  if (hours > 0) {
    return rest > 0
      ? text('duration_hours_minutes', { hours, minutes: rest })
      : text('duration_hours', { hours });
  }
  return text('duration_minutes', { minutes: rest });
}

export function clockText(time: number): string {
  return text('journey_clock', {
    date: dateText(time),
    time: hourText(time),
  });
}

export function hourText(time: number): string {
  const { hours, minutes } = clockOf(time);
  return `${twoDigits(hours)}:${twoDigits(minutes)}`;
}

export function dateText(time: number): string {
  const { day, cycle } = calendarOf(time);
  return text('journey_date', { day, cycle });
}
