import { accepts, mayTakeOut, pieceAt, type SlotRef } from '../character/slots.ts';
import type { Character, GameState, Piece } from './gameState.ts';

type WeaponStat = 'attack' | 'precision' | 'range' | 'slots';

interface StatChange {
  readonly stat: string;
  readonly change: number;
}

export interface PieceDiff {
  readonly stats: readonly StatChange[];
  readonly gained: readonly string[];
  readonly lost: readonly string[];
}

const NO_DIFF: PieceDiff = { stats: [], gained: [], lost: [] };

function gemNames(state: GameState, piece: Piece | null): string[] {
  if (piece?.kind === 'weapon') {
    return piece.gems.flatMap((gem) => (gem ? [state.gems[gem.gem]?.name ?? gem.gem] : []));
  }
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return gem?.type === 'skill' ? [gem.name] : [];
}

function changes(
  before: Readonly<Record<string, number>>,
  after: Readonly<Record<string, number>>,
) {
  const stats = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return stats
    .map((stat) => ({ stat, change: (after[stat] ?? 0) - (before[stat] ?? 0) }))
    .filter((each) => each.change !== 0);
}

function weaponStats(state: GameState, piece: Piece | null): Record<WeaponStat, number> {
  const weapon = piece?.kind === 'weapon' ? state.weapons[piece.weapon] : undefined;
  return {
    attack: weapon?.baseAttack ?? 0,
    precision: weapon?.armourClassReduction ?? 0,
    range: weapon?.range ?? 0,
    slots: piece?.kind === 'weapon' ? piece.gems.length : 0,
  };
}

function gemStats(state: GameState, piece: Piece | null): Readonly<Record<string, number>> {
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return Object.fromEntries(
    Object.entries(gem?.bonus ?? {}).flatMap(([stat, value]) =>
      value === undefined ? [] : [[stat, value]],
    ),
  );
}

export function pieceDiff(state: GameState, found: Piece, there: Piece | null): PieceDiff {
  if (found.kind === 'device') {
    return NO_DIFF;
  }
  const stats =
    found.kind === 'weapon'
      ? changes(weaponStats(state, there), weaponStats(state, found))
      : changes(gemStats(state, there), gemStats(state, found));
  const had = gemNames(state, there);
  const has = gemNames(state, found);
  return {
    stats,
    gained: has.filter((name) => !had.includes(name)),
    lost: had.filter((name) => !has.includes(name)),
  };
}

interface StatRow {
  readonly stat: string;
  readonly before: number;
  readonly after: number;
}

export function statRows(state: GameState, found: Piece, there: Piece | null): StatRow[] {
  if (found.kind === 'device') {
    return [];
  }
  const before = found.kind === 'weapon' ? weaponStats(state, there) : gemStats(state, there);
  const after = found.kind === 'weapon' ? weaponStats(state, found) : gemStats(state, found);
  const stats = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  return stats
    .map((stat) => ({
      stat,
      before: (before as Record<string, number>)[stat] ?? 0,
      after: (after as Record<string, number>)[stat] ?? 0,
    }))
    .filter((row) => row.before !== 0 || row.after !== 0);
}

function candidates(character: Character): SlotRef[] {
  const id = character.id;
  return [
    ...character.weapons.map((_, index): SlotRef => ({ character: id, area: 'weapons', index })),
    ...character.passives.map((_, index): SlotRef => ({ character: id, area: 'passives', index })),
    ...character.skills.map((_, index): SlotRef => ({ character: id, area: 'skills', index })),
    ...character.weapons.flatMap((weapon, index) =>
      (weapon?.gems ?? []).map(
        (_, gemIndex): SlotRef => ({ character: id, area: 'weaponGems', index, gemIndex }),
      ),
    ),
  ];
}

function groupOf(slot: SlotRef): string {
  return slot.area === 'weaponGems' ? `${slot.area}:${slot.index}` : slot.area;
}

function occupantKey(piece: Piece | null | undefined): string {
  if (!piece) {
    return 'free';
  }
  return piece.kind === 'gem' ? piece.gem : piece.kind === 'weapon' ? piece.weapon : 'device';
}

export function spoilTargets(state: GameState, character: Character, piece: Piece): SlotRef[] {
  const seen = new Set<string>();
  return candidates(character).filter((slot) => {
    const there = pieceAt(character, slot);
    if (there === undefined || !accepts(state, slot, piece)) {
      return false;
    }
    if (there && !mayTakeOut(state, slot, there)) {
      return false;
    }
    const key =
      slot.area === 'weapons' ? `weapons:${slot.index}` : `${groupOf(slot)}:${occupantKey(there)}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
