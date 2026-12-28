import { DAY_PARTS, type DayPart } from '../world/sun.ts';

export const ROAD_KINDS = ['near', 'wild', 'any'] as const;

export type RoadKind = (typeof ROAD_KINDS)[number];

export const MOST_WEIGHT = 10;

export const MOST_REST_DAYS = 30;

export interface RoadEncounter {
  readonly when: DayPart;
  readonly roads: RoadKind;
  readonly weight: number;
  readonly restDays: number;
}

export function roadFits(value: unknown): value is RoadEncounter {
  const road = (value ?? {}) as RoadEncounter;
  return (
    typeof value === 'object' &&
    DAY_PARTS.includes(road.when) &&
    ROAD_KINDS.includes(road.roads) &&
    Number.isInteger(road.weight) &&
    road.weight >= 1 &&
    road.weight <= MOST_WEIGHT &&
    Number.isInteger(road.restDays) &&
    road.restDays >= 0 &&
    road.restDays <= MOST_REST_DAYS
  );
}

export const NEW_ROAD: RoadEncounter = { when: 'any', roads: 'any', weight: 3, restDays: 3 };
