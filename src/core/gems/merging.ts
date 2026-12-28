import { accepts, mayTakeOut, pieceAt, type SlotRef, withPieceAt } from '../character/slots.ts';
import type { Character, GameState, Piece, WeaponPiece } from '../state/gameState.ts';
import { partyHasDevice } from './devices.ts';
import { type Gem, mergeCost, type Weapon } from './gems.ts';

export const FIRST_FACE = 1;
export const LAST_FACE = 20;

export type MergeProblem =
  | 'pick_gems'
  | 'not_same_gem'
  | 'no_evolution'
  | 'wrong_count'
  | 'no_device';

interface FaceRange {
  readonly from: number;
  readonly to: number;
}

type Merged =
  | { readonly kind: 'gem'; readonly piece: Gem }
  | { readonly kind: 'weapon'; readonly piece: Weapon };

interface MergeOutcome {
  readonly from: number;
  readonly to: number;
  readonly into: Merged;
}

export type MergeSpot = Omit<SlotRef, 'character'>;

interface MergePlan {
  readonly merging: Merged;
  readonly cost: number;
  readonly outcomes: readonly MergeOutcome[];
  readonly spots: readonly MergeSpot[];
}

export const MERGE_AREAS: readonly SlotRef['area'][] = [
  'bank',
  'passives',
  'weapons',
  'weaponGems',
];

export function spotKey(spot: MergeSpot): string {
  return `${spot.area}|${spot.index}|${spot.gemIndex ?? ''}`;
}

export function evolutionsCover(evolutions: readonly FaceRange[]): boolean {
  if (evolutions.length === 0) {
    return true;
  }
  const sorted = [...evolutions].sort((a, b) => a.from - b.from);
  let next = FIRST_FACE;
  for (const row of sorted) {
    if (row.from !== next || row.to < row.from) {
      return false;
    }
    next = row.to + 1;
  }
  return next === LAST_FACE + 1;
}

export function refilled<T extends FaceRange>(evolutions: readonly T[]): T[] {
  const sorted = [...evolutions].sort((a, b) => a.from - b.from);
  return sorted.map((row, index) => ({
    ...row,
    from: index === 0 ? FIRST_FACE : (sorted[index - 1]?.to ?? 0) + 1,
    to: index === sorted.length - 1 ? LAST_FACE : row.to,
  }));
}

export function mergedOf(state: GameState, piece: Piece | null | undefined): Merged | null {
  if (piece?.kind === 'gem') {
    const gem = state.gems[piece.gem];
    return gem ? { kind: 'gem', piece: gem } : null;
  }
  if (piece?.kind === 'weapon') {
    const weapon = state.weapons[piece.weapon];
    return weapon ? { kind: 'weapon', piece: weapon } : null;
  }
  return null;
}

function outcomesOf(state: GameState, merging: Merged): MergeOutcome[] | null {
  const rows: MergeOutcome[] = [];
  if (merging.kind === 'gem') {
    for (const row of merging.piece.evolutions) {
      const into = state.gems[row.gem];
      if (!into) {
        return null;
      }
      rows.push({ from: row.from, to: row.to, into: { kind: 'gem', piece: into } });
    }
  } else {
    for (const row of merging.piece.evolutions) {
      const into = state.weapons[row.weapon];
      if (!into) {
        return null;
      }
      rows.push({ from: row.from, to: row.to, into: { kind: 'weapon', piece: into } });
    }
  }
  return rows;
}

export interface MergeRule {
  readonly merging: Merged;
  readonly cost: number;
  readonly outcomes: readonly MergeOutcome[];
}

export function mergeRule(state: GameState, merging: Merged): MergeRule | null {
  const outcomes = outcomesOf(state, merging);
  const cost = mergeCost(merging.piece.rarity);
  return cost && outcomes && outcomes.length > 0 ? { merging, cost, outcomes } : null;
}

export function madePiece(into: Merged): Piece {
  return into.kind === 'gem' ? { kind: 'gem', gem: into.piece.id } : forgedWeapon(into.piece);
}

export function mergePlan(
  state: GameState,
  character: Character,
  spots: readonly MergeSpot[],
): MergePlan | MergeProblem {
  const refs = spots.map((spot): SlotRef => ({ ...spot, character: character.id }));
  const pieces = refs.map((ref) => {
    const piece = MERGE_AREAS.includes(ref.area) ? pieceAt(character, ref) : null;
    return piece && mayTakeOut(state, ref, piece) ? mergedOf(state, piece) : null;
  });
  const [first] = pieces;
  if (!first || pieces.some((piece) => piece === null)) {
    return 'pick_gems';
  }
  const same = pieces.every(
    (piece) => piece?.kind === first.kind && piece.piece.id === first.piece.id,
  );
  if (new Set(spots.map(spotKey)).size !== spots.length || !same) {
    return 'not_same_gem';
  }
  const outcomes = outcomesOf(state, first);
  const cost = mergeCost(first.piece.rarity);
  if (!cost || !outcomes || outcomes.length === 0) {
    return 'no_evolution';
  }
  if (spots.length !== cost) {
    return 'wrong_count';
  }
  if (!partyHasDevice(state, cost)) {
    return 'no_device';
  }
  return { merging: first, cost, outcomes, spots };
}

export function needsRoll(plan: Pick<MergeRule, 'outcomes'>): boolean {
  return plan.outcomes.length > 1;
}

export function outcomeFor(plan: Pick<MergeRule, 'outcomes'>, face: number): Merged | undefined {
  return plan.outcomes.find((outcome) => face >= outcome.from && face <= outcome.to)?.into;
}

export function forgedWeapon(weapon: Weapon): WeaponPiece {
  return {
    kind: 'weapon',
    weapon: weapon.id,
    gems: Array.from({ length: weapon.gemSlots }, (_, slot) => {
      const gem = weapon.gems[slot];
      return gem === undefined ? null : { kind: 'gem' as const, gem };
    }),
  };
}

function homeOf(state: GameState, character: Character, plan: MergePlan, made: Piece): MergeSpot {
  const equipped = plan.spots.find(
    (spot) => spot.area !== 'bank' && accepts(state, { ...spot, character: character.id }, made),
  );
  const banked = plan.spots
    .filter((spot) => spot.area === 'bank')
    .sort((a, b) => a.index - b.index)[0];
  return equipped ?? banked ?? plan.spots[0] ?? { area: 'bank', index: 0 };
}

export function merged(
  state: GameState,
  character: Character,
  plan: MergePlan,
  into: Merged,
): Character {
  const made = madePiece(into);
  const emptied = plan.spots.reduce(
    (being, spot) => withPieceAt(being, { ...spot, character: character.id }, null),
    character,
  );
  const home = homeOf(state, character, plan, made);
  return withPieceAt(emptied, { ...home, character: character.id }, made);
}
