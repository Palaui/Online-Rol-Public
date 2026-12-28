export const BEDROOMS = 4;
const BEDROOM_ROLES = [
  'bed',
  'rug',
  'chest',
  'side',
  'candle',
  'glow',
  'wardrobe',
  'extra',
] as const;
export type BedroomRole = (typeof BEDROOM_ROLES)[number];

export interface DecorBed {
  readonly bedroom: number;
  readonly role: BedroomRole;
}

export function isBedroom(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= BEDROOMS;
}

export function isDecorBed(value: unknown): value is DecorBed {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const bed = value as Record<string, unknown>;
  return isBedroom(bed.bedroom) && BEDROOM_ROLES.some((role) => role === bed.role);
}
