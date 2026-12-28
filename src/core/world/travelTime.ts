export const CELL_MINUTES = 15;
export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const LONGEST_TRAVEL_DAYS = 60;
export function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export const FIRST_MORNING = 8 * MINUTES_PER_HOUR;

export const TRAVEL_STEPS: readonly number[] = [
  15,
  30,
  45,
  60,
  90,
  120,
  180,
  240,
  300,
  360,
  480,
  600,
  720,
  ...Array.from({ length: LONGEST_TRAVEL_DAYS }, (_, index) => (index + 1) * MINUTES_PER_DAY),
];

interface Span {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
}

export function travelFits(minutes: number): boolean {
  return TRAVEL_STEPS.includes(minutes);
}

export function nearestTravel(minutes: number): number {
  return TRAVEL_STEPS.reduce((best, step) =>
    Math.abs(step - minutes) < Math.abs(best - minutes) ? step : best,
  );
}

export function travelForCells(cells: number): number {
  return nearestTravel(cells * CELL_MINUTES);
}

export function spanOf(minutes: number): Span {
  const whole = Math.max(0, Math.round(minutes));
  return {
    days: Math.floor(whole / MINUTES_PER_DAY),
    hours: Math.floor((whole % MINUTES_PER_DAY) / MINUTES_PER_HOUR),
    minutes: whole % MINUTES_PER_HOUR,
  };
}

export function clockOf(time: number): Span {
  const span = spanOf(time);
  return { ...span, days: span.days + 1 };
}
