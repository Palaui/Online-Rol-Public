export const REGIONS = ['bruma_valley'] as const;

export type Region = (typeof REGIONS)[number];

export const FIRST_REGION: Region = 'bruma_valley';

export function isRegion(value: unknown): value is Region {
  return REGIONS.includes(value as Region);
}

export function regionOf(place: { readonly region?: Region }): Region {
  return isRegion(place.region) ? place.region : FIRST_REGION;
}
