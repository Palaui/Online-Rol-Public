import { defaultFace, isPortrait, type Portrait } from '../character/portrait.ts';
import { JOINABLE, type Joinable } from '../decisions/decisions.ts';
import { personOn } from '../map/people.ts';
import { personPortrait, vendorPortrait } from '../map/personFace.ts';
import type { GameState } from '../state/gameState.ts';
import type { Scene } from './scenes.ts';

export type SceneFace = (
  | { readonly person: { readonly map: string; readonly person: string } }
  | { readonly vendor: string }
  | { readonly portrait: Portrait }
) & { readonly group?: Joinable };

export function speakerGroup(scene: Scene, speaker: string): Joinable | null {
  return scene.faces?.[speaker]?.group ?? null;
}

export function speakerPortrait(state: GameState, scene: Scene, speaker: string): Portrait {
  const face = scene.faces?.[speaker];
  if (face && 'person' in face) {
    const person = personOn(state, face.person.map, face.person.person);
    if (person) {
      return personPortrait(person);
    }
  }
  if (face && 'vendor' in face) {
    const vendor = scene.vendors.find((each) => each.id === face.vendor);
    if (vendor) {
      return vendorPortrait(vendor);
    }
  }
  if (face && 'portrait' in face) {
    return face.portrait;
  }
  return defaultFace(`${scene.id}:${speaker}`);
}

export function sceneFaceFits(state: GameState, scene: Scene, face: SceneFace): boolean {
  if (face.group !== undefined && !JOINABLE.includes(face.group)) {
    return false;
  }
  if ('person' in face) {
    return personOn(state, face.person.map, face.person.person) !== undefined;
  }
  if ('vendor' in face) {
    return scene.vendors.some((vendor) => vendor.id === face.vendor);
  }
  return isPortrait(face.portrait);
}

export function isSceneFace(value: unknown): value is SceneFace {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const face = value as Record<string, unknown>;
  const person = face.person as Record<string, unknown> | undefined;
  const group = face.group;
  if (group !== undefined && !JOINABLE.includes(group as Joinable)) {
    return false;
  }
  return (
    (typeof person === 'object' &&
      person !== null &&
      typeof person.map === 'string' &&
      typeof person.person === 'string') ||
    typeof face.vendor === 'string' ||
    isPortrait(face.portrait)
  );
}
