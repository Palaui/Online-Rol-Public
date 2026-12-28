import type { FamilyKind } from '../core/families/families.ts';
import { familiesOf } from '../core/families/families.ts';
import type { BookChapter, BookPage } from '../core/map/brush.ts';
import { isRevealed } from '../core/reveal/reveal.ts';
import type { GameState } from '../core/state/gameState.ts';
import { PLACE_KINDS, type Place } from '../core/world/places.ts';
import { visibleDecisions } from './decisionEntries.ts';
import { visibleFactions } from './groupEntries.ts';
import { visibleLooks } from './lookEntries.ts';
import { visibleMounts } from './mountEntries.ts';
import { visibleQuests } from './questEntries.ts';

export const LOOSE = '';

interface Listed {
  readonly id: string;
  readonly family: string | null;
}

interface Ranked extends Listed {
  readonly name: string;
  readonly rarity: number;
}

export function byRarity<T extends { readonly rarity: number; readonly name: string }>(
  a: T,
  b: T,
): number {
  return a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca');
}

export function visibleMembers<T extends Listed>(
  state: GameState,
  kind: FamilyKind,
  items: readonly T[],
): T[] {
  if (state.profile === 'master') {
    return [...items];
  }
  const known = (item: T) => isRevealed(state, kind, item.id);
  const families = new Set(items.filter(known).map((item) => item.family));
  return items.filter((item) => known(item) || (item.family !== null && families.has(item.family)));
}

function membersOf(state: GameState, kind: FamilyKind): Ranked[] {
  return visibleMembers(state, kind, Object.values(kind === 'gem' ? state.gems : state.monsters));
}

export function sectionOf(state: GameState, kind: FamilyKind, item: Listed): string {
  return item.family !== null && item.family in familiesOf(state, kind) ? item.family : LOOSE;
}

function familySections(state: GameState, kind: FamilyKind): string[] {
  const families = familiesOf(state, kind);
  const shown = membersOf(state, kind);
  const named = Object.values(families)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
    .filter(
      (family) => state.profile === 'master' || shown.some((item) => item.family === family.id),
    )
    .map((family) => family.id);
  const loose = shown.some((item) => sectionOf(state, kind, item) === LOOSE);
  return [...named, ...(loose ? [LOOSE] : [])];
}

function bookPlaces(state: GameState): Place[] {
  return Object.values(state.places)
    .filter((place) => state.profile === 'master' || place.discovered)
    .sort(
      (a, b) =>
        PLACE_KINDS.indexOf(a.kind) - PLACE_KINDS.indexOf(b.kind) ||
        a.name.localeCompare(b.name, 'ca'),
    );
}

function familyChapter(state: GameState, chapter: BookChapter, kind: FamilyKind): BookPage[] {
  const members = membersOf(state, kind).sort(byRarity);
  return familySections(state, kind).flatMap((section) => [
    { chapter, section, entry: null },
    ...members
      .filter((item) => sectionOf(state, kind, item) === section)
      .map((item) => ({ chapter, section, entry: item.id })),
  ]);
}

export function bookOutline(state: GameState): BookPage[] {
  const index = (chapter: BookChapter): BookPage => ({ chapter, section: null, entry: null });
  const weapons = Object.values(state.weapons)
    .filter((weapon) => state.profile === 'master' || isRevealed(state, 'weapon', weapon.id))
    .sort(byRarity);
  return [
    index('quests'),
    ...visibleQuests(state).map((quest) => ({
      chapter: 'quests' as const,
      section: null,
      entry: quest.id,
    })),
    index('groups'),
    ...visibleFactions(state).map((faction) => ({
      chapter: 'groups' as const,
      section: null,
      entry: faction,
    })),
    index('decisions'),
    ...visibleDecisions(state).map((decision) => ({
      chapter: 'decisions' as const,
      section: null,
      entry: decision.id,
    })),
    index('notes'),
    index('gems'),
    ...familyChapter(state, 'gems', 'gem'),
    index('weapons'),
    ...weapons.map((weapon) => ({ chapter: 'weapons' as const, section: null, entry: weapon.id })),
    index('bestiary'),
    ...familyChapter(state, 'bestiary', 'monster'),
    index('places'),
    ...bookPlaces(state).map((place) => ({
      chapter: 'places' as const,
      section: null,
      entry: place.id,
    })),
    index('looks'),
    ...visibleLooks(state).map((look) => ({
      chapter: 'looks' as const,
      section: null,
      entry: look.id,
    })),
    index('mounts'),
    ...visibleMounts(state).map((mount) => ({
      chapter: 'mounts' as const,
      section: null,
      entry: mount.id,
    })),
  ];
}
