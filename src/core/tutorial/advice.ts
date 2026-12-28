import { voters } from '../decisions/decisions.ts';
import { partyHasDevice } from '../gems/devices.ts';
import { coinValue } from '../shops/shops.ts';
import type { Character, GameState, Piece } from '../state/gameState.ts';
import { closerOf, EVERYONE, MASTER_SEEN } from './seenBy.ts';

export const ADVICE_KINDS = ['equip', 'merge', 'shop', 'skills', 'grow'] as const;
export type AdviceKind = (typeof ADVICE_KINDS)[number];

export interface Advice {
  readonly kind: AdviceKind;
  readonly seen: readonly string[];
  readonly map?: string;
  readonly wipes?: number;
}

export type AdviceAction = { readonly type: 'adviceSeen'; readonly character?: string };

const RICH_COINS = 40;
const WIPES_TO_GROW = 2;

function gemsOf(pieces: readonly (Piece | null)[]): string[] {
  return pieces.flatMap((piece) => (piece?.kind === 'gem' ? [piece.gem] : []));
}

function canEquip(state: GameState, character: Character): boolean {
  const empty = character.passives.some((piece) => piece === null);
  return empty && gemsOf(character.bank).some((gem) => state.gems[gem]?.type === 'playerPassive');
}

function canMerge(state: GameState, party: readonly Character[]): boolean {
  const owned = party.flatMap((character) =>
    gemsOf([...character.bank, ...character.passives]).filter(
      (gem) => state.gems[gem]?.type !== 'money',
    ),
  );
  return partyHasDevice(state) && owned.some((gem, index) => owned.indexOf(gem) !== index);
}

export function adviceFor(state: GameState, ids: readonly string[]): AdviceKind {
  const party = ids.flatMap((id) => state.characters[id] ?? []);
  if (party.some((character) => canEquip(state, character))) {
    return 'equip';
  }
  if (canMerge(state, party)) {
    return 'merge';
  }
  const coins = party.reduce(
    (sum, character) =>
      sum + character.bank.reduce((each, piece) => each + coinValue(state, piece), 0),
    0,
  );
  return coins >= RICH_COINS ? 'shop' : 'skills';
}

export function adviceAfterWipe(
  state: GameState,
  ids: readonly string[],
  map: string | null,
): Advice {
  const before = state.advice;
  const wipes = map !== null && before?.map === map ? (before.wipes ?? 1) + 1 : 1;
  const kind = wipes >= WIPES_TO_GROW ? 'grow' : adviceFor(state, ids);
  return { kind, seen: [], ...(map === null ? {} : { map, wipes }) };
}

export function adviceShown(state: GameState, viewer: string | null): AdviceKind | null {
  const advice = state.advice;
  if (!advice || advice.seen.includes(EVERYONE)) {
    return null;
  }
  if (advice.seen.includes(viewer ?? MASTER_SEEN)) {
    return null;
  }
  return voters(state).every((character) => advice.seen.includes(character)) ? null : advice.kind;
}

export function reduceAdvice(state: GameState, action: AdviceAction): GameState {
  const advice = state.advice;
  const who = action.character ?? closerOf(state);
  if (!advice || who === null || advice.seen.includes(who)) {
    return state;
  }
  if (who !== EVERYONE && who !== MASTER_SEEN && !voters(state).includes(who)) {
    return state;
  }
  return { ...state, advice: { ...advice, seen: [...advice.seen, who] } };
}
