import type { Place, WorldPath } from '../core/world/places.ts';
import type { WorldMap } from '../core/world/worldMap.ts';
import { worldContent } from './world.ts';

export function sampleWorld(): WorldMap {
  return worldContent().world;
}

export function samplePlaces(): Readonly<Record<string, Place>> {
  return worldContent().places;
}

export function samplePaths(): Readonly<Record<string, WorldPath>> {
  return worldContent().paths;
}
