import { mayTakeOut, pieceAt, type SlotRef, withPieceAt } from '../character/slots.ts';
import { mayActFor, withCharacter } from '../state/beings.ts';
import type { Character, GameState, GemPiece, Piece } from '../state/gameState.ts';
import { partyHasDevice } from './devices.ts';
import { forgedWeapon } from './merging.ts';

export const TIER_DUST = 2;
export const TIER_DEVICE = 3;

type TierKind = 'gem' | 'weapon';

export type TierAction =
  | { readonly type: 'dismantle'; readonly slot: SlotRef }
  | {
      readonly type: 'tierUp';
      readonly slot: SlotRef;
      readonly into: string;
      readonly rent?: string;
    };

interface Evolving {
  readonly id: string;
  readonly rarity: number;
  readonly evolutions: readonly { readonly from: number; readonly to: number }[];
}

function itemsOf(state: GameState, kind: TierKind): Readonly<Record<string, Evolving>> {
  return kind === 'gem' ? state.gems : state.weapons;
}

function targetOf(kind: TierKind, row: Evolving['evolutions'][number]): string {
  return kind === 'gem'
    ? (row as unknown as { readonly gem: string }).gem
    : (row as unknown as { readonly weapon: string }).weapon;
}

function mainParent(items: Readonly<Record<string, Evolving>>, kind: TierKind, id: string) {
  return Object.values(items).find((item) =>
    item.evolutions.some((row) => row.from === 1 && targetOf(kind, row) === id),
  );
}

function plainLine(state: GameState, kind: TierKind, id: string): string[] {
  const items = itemsOf(state, kind);
  let root = id;
  for (let parent = mainParent(items, kind, root); parent; parent = mainParent(items, kind, root)) {
    root = parent.id;
  }
  const line = [root];
  for (let at = items[root]; at; ) {
    const next = at.evolutions.find((row) => row.from === 1);
    const id = next ? targetOf(kind, next) : undefined;
    if (!id || line.includes(id)) {
      break;
    }
    line.push(id);
    at = items[id];
  }
  return line;
}

function luckyLine(state: GameState, kind: TierKind, plain: readonly string[]): string[] {
  const items = itemsOf(state, kind);
  const found: string[] = [];
  const queue = plain.flatMap(
    (id) =>
      items[id]?.evolutions.filter((row) => row.from > 1).map((row) => targetOf(kind, row)) ?? [],
  );
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    if (found.includes(id) || plain.includes(id)) {
      continue;
    }
    found.push(id);
    queue.push(...(items[id]?.evolutions.map((row) => targetOf(kind, row)) ?? []));
  }
  return found;
}

const luckyCache = new WeakMap<object, ReadonlySet<string>>();

function luckyTargets(state: GameState, kind: TierKind): ReadonlySet<string> {
  const items = itemsOf(state, kind);
  const cached = luckyCache.get(items);
  if (cached) {
    return cached;
  }
  const lucky = new Set(
    Object.values(items).flatMap((item) =>
      item.evolutions.filter((row) => row.from > 1).map((row) => targetOf(kind, row)),
    ),
  );
  luckyCache.set(items, lucky);
  return lucky;
}

const UNTIERED_GEM_TYPES: readonly string[] = ['money', 'dust'];

export function pieceTier(state: GameState, kind: TierKind, id: string): number | null {
  const gem = kind === 'gem' ? state.gems[id] : undefined;
  if (!(id in itemsOf(state, kind)) || (gem && UNTIERED_GEM_TYPES.includes(gem.type))) {
    return null;
  }
  return isTierOne(state, kind, id) ? 1 : 0;
}

export function isTierOne(state: GameState, kind: TierKind, id: string): boolean {
  const items = itemsOf(state, kind);
  const lucky = luckyTargets(state, kind);
  const seen = new Set<string>();
  for (let at: string | undefined = id; at !== undefined && !seen.has(at); ) {
    if (lucky.has(at)) {
      return true;
    }
    seen.add(at);
    at = mainParent(items, kind, at)?.id;
  }
  return false;
}

export function tierVariants(state: GameState, kind: TierKind, id: string): string[] {
  const items = itemsOf(state, kind);
  const item = items[id];
  if (!item || isTierOne(state, kind, id)) {
    return [];
  }
  return luckyLine(state, kind, plainLine(state, kind, id)).filter(
    (each) => items[each]?.rarity === item.rarity,
  );
}

export function dustOf(state: GameState, rarity: number): string | null {
  return (
    Object.values(state.gems).find((gem) => gem.type === 'dust' && gem.rarity === rarity)?.id ??
    null
  );
}

export function kindOf(piece: Piece | null | undefined): TierKind | null {
  return piece?.kind === 'gem' ? 'gem' : piece?.kind === 'weapon' ? 'weapon' : null;
}

export function idOf(piece: Piece): string {
  return piece.kind === 'gem' ? piece.gem : piece.kind === 'weapon' ? piece.weapon : '';
}

export function dismantleYield(state: GameState, piece: Piece | null | undefined): number {
  const kind = kindOf(piece);
  if (!piece || !kind) {
    return 0;
  }
  if (kind === 'gem') {
    const type = state.gems[idOf(piece)]?.type;
    if (
      type === 'money' ||
      type === 'dust' ||
      type === 'food' ||
      type === 'core' ||
      type === undefined
    ) {
      return 0;
    }
  }
  const rarity = itemsOf(state, kind)[idOf(piece)]?.rarity;
  if (rarity === undefined || dustOf(state, rarity) === null) {
    return 0;
  }
  return isTierOne(state, kind, idOf(piece)) ? 2 : 1;
}

function dustSlots(character: Character, dust: string): number[] {
  return character.bank.flatMap((piece, index) =>
    piece?.kind === 'gem' && piece.gem === dust ? [index] : [],
  );
}

export function dustHeld(state: GameState, character: Character, rarity: number): number {
  const dust = dustOf(state, rarity);
  return dust ? dustSlots(character, dust).length : 0;
}

function withoutGems(held: readonly GemPiece[], gone: readonly (GemPiece | null)[]): GemPiece[] {
  const left = [...held];
  for (const each of gone) {
    const same = each ? left.findIndex((gem) => gem.gem === each.gem) : -1;
    if (same >= 0) {
      left.splice(same, 1);
    }
  }
  return left;
}

function socketedBy(state: GameState, piece: Piece): GemPiece[] {
  if (piece.kind !== 'weapon') {
    return [];
  }
  const weapon = state.weapons[piece.weapon];
  const own = weapon ? forgedWeapon(weapon).gems : [];
  return withoutGems(
    piece.gems.filter((gem): gem is GemPiece => gem !== null),
    own,
  );
}

export function holdsGems(state: GameState, piece: Piece | null | undefined): boolean {
  return piece ? socketedBy(state, piece).length > 0 : false;
}

function dismantle(state: GameState, slot: SlotRef): GameState {
  const character = state.characters[slot.character];
  const piece = character && pieceAt(character, slot);
  const count = dismantleYield(state, piece);
  const kind = kindOf(piece);
  if (
    !character ||
    !piece ||
    !kind ||
    count === 0 ||
    holdsGems(state, piece) ||
    !mayTakeOut(state, slot, piece)
  ) {
    return state;
  }
  const dust = dustOf(state, itemsOf(state, kind)[idOf(piece)]?.rarity ?? -1);
  if (!dust || slot.area === 'core') {
    return state;
  }
  const emptied = withPieceAt(character, slot, null);
  const free = emptied.bank.flatMap((each, index) => (each === null ? [index] : []));
  if (free.length < count) {
    return state;
  }
  const chosen =
    slot.area === 'bank' ? [slot.index, ...free.filter((index) => index !== slot.index)] : free;
  const bank = emptied.bank.map((each, index) =>
    chosen.slice(0, count).includes(index) ? ({ kind: 'gem', gem: dust } as const) : each,
  );
  return withCharacter(state, { ...emptied, bank });
}

export function rearmed(state: GameState, into: string, old: Piece): Piece | null {
  const weapon = state.weapons[into];
  if (!weapon || old.kind !== 'weapon') {
    return null;
  }
  const forged = forgedWeapon(weapon);
  const made = old.extraSlot
    ? { ...forged, gems: [...forged.gems, null], extraSlot: true as const }
    : forged;
  const moving = withoutGems(socketedBy(state, old), made.gems);
  if (moving.length > made.gems.filter((slot) => slot === null).length) {
    return null;
  }
  return { ...made, gems: made.gems.map((slot) => slot ?? moving.shift() ?? null) };
}

function tierUp(state: GameState, slot: SlotRef, into: string): GameState {
  const character = state.characters[slot.character];
  const piece = character && pieceAt(character, slot);
  const kind = kindOf(piece);
  if (!character || !piece || !kind || !partyHasDevice(state, TIER_DEVICE)) {
    return state;
  }
  const item = itemsOf(state, kind)[idOf(piece)];
  const dust = item ? dustOf(state, item.rarity) : null;
  if (!item || !dust || !tierVariants(state, kind, item.id).includes(into)) {
    return state;
  }
  const spent = dustSlots(character, dust).filter(
    (index) => !(slot.area === 'bank' && slot.index === index),
  );
  if (spent.length < TIER_DUST) {
    return state;
  }
  const made: Piece | null =
    kind === 'gem' ? { kind: 'gem', gem: into } : rearmed(state, into, piece);
  if (!made) {
    return state;
  }
  const paid = {
    ...character,
    bank: character.bank.map((each, index) =>
      spent.slice(0, TIER_DUST).includes(index) ? null : each,
    ),
  };
  return withCharacter(state, withPieceAt(paid, slot, made));
}

export function reduceTiers(state: GameState, action: TierAction): GameState {
  const owner = state.characters[action.slot.character];
  if (!owner || !mayActFor(state, owner.id)) {
    return state;
  }
  if (action.type === 'dismantle') {
    return dismantle(state, action.slot);
  }
  return tierUp(state, action.slot, action.into);
}
