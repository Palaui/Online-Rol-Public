import type { GameState } from '../state/gameState.ts';
import { GEM_TYPES, type Gem, STATS, type Stat, type Weapon } from './gems.ts';

export const FILTER_KINDS = [...GEM_TYPES, 'weapon', 'device'] as const;
export type FilterKind = (typeof FILTER_KINDS)[number];

export interface PieceFilter {
  readonly words: string;
  readonly kind: FilterKind | null;
  readonly rarities: readonly number[];
  readonly family: string | null;
  readonly stat: Stat | null;
}

export interface FilterFacts {
  readonly name: string;
  readonly kind: FilterKind;
  readonly rarity: number;
  readonly family: string | null;
  readonly stats: readonly Stat[];
}

export const NO_FILTER: PieceFilter = {
  words: '',
  kind: null,
  rarities: [],
  family: null,
  stat: null,
};

export function isFiltering(filter: PieceFilter): boolean {
  return (
    filter.words.trim() !== '' ||
    filter.kind !== null ||
    filter.rarities.length > 0 ||
    filter.family !== null ||
    filter.stat !== null
  );
}

export function plainWords(words: string): string {
  return words.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function raisedStats(bonuses: readonly Readonly<Partial<Record<Stat, number>>>[]): Stat[] {
  return STATS.filter((stat) => bonuses.some((bonus) => (bonus[stat] ?? 0) > 0));
}

export function gemFacts(gem: Gem): FilterFacts {
  return {
    name: gem.name,
    kind: gem.type,
    rarity: gem.rarity,
    family: gem.family,
    stats: raisedStats([gem.bonus]),
  };
}

export function weaponFacts(state: GameState, weapon: Weapon): FilterFacts {
  const preset = weapon.gems.flatMap((id) => {
    const gem = state.gems[id];
    return gem ? [gem.bonus] : [];
  });
  const own = weapon.armourClassReduction > 0 ? [{ armourClassReduction: 1 }] : [];
  return {
    name: weapon.name,
    kind: 'weapon',
    rarity: weapon.rarity,
    family: null,
    stats: raisedStats([...own, ...preset]),
  };
}

export function matchesFilter(facts: FilterFacts, filter: PieceFilter): boolean {
  const words = plainWords(filter.words);
  return (
    (words === '' || plainWords(facts.name).includes(words)) &&
    (filter.kind === null || facts.kind === filter.kind) &&
    (filter.rarities.length === 0 || filter.rarities.includes(facts.rarity)) &&
    (filter.family === null || facts.family === filter.family) &&
    (filter.stat === null || facts.stats.includes(filter.stat))
  );
}
