import type { GameState } from '../state/gameState.ts';

const REVEAL_KINDS = ['gem', 'weapon', 'monster'] as const;
export type RevealKind = (typeof REVEAL_KINDS)[number];
export type FamilyKind = Exclude<RevealKind, 'weapon'>;

export type Revealed = Readonly<Record<RevealKind, readonly string[]>>;

export const NOTHING_REVEALED: Revealed = { gem: [], weapon: [], monster: [] };

export type RevealAction =
  | {
      readonly type: 'revealPiece';
      readonly kind: RevealKind;
      readonly id: string;
      readonly shown: boolean;
    }
  | {
      readonly type: 'revealFamily';
      readonly kind: FamilyKind;
      readonly family: string;
      readonly upTo: number;
    };

function itemsOf(state: GameState, kind: RevealKind): Readonly<Record<string, unknown>> {
  switch (kind) {
    case 'gem':
      return state.gems;
    case 'weapon':
      return state.weapons;
    case 'monster':
      return state.monsters;
  }
}

export function knownFromStart(state: GameState, kind: RevealKind, id: string): boolean {
  const offered = state.creation;
  if (kind === 'weapon') {
    return offered?.weapons.some((weapon) => weapon.weapon === id) ?? false;
  }
  if (kind === 'monster') {
    return false;
  }
  return (
    (offered?.gems.includes(id) ?? false) ||
    (offered?.weapons.some((weapon) => weapon.gems.includes(id)) ?? false) ||
    Object.values(state.characters).some((character) => character.core?.gem === id)
  );
}

function setInRevealedWeapon(state: GameState, gem: string): boolean {
  return state.revealed.weapon.some((weapon) => state.weapons[weapon]?.gems.includes(gem));
}

export function isRevealed(state: GameState, kind: RevealKind, id: string): boolean {
  return (
    state.revealed[kind].includes(id) ||
    knownFromStart(state, kind, id) ||
    (kind === 'gem' && setInRevealedWeapon(state, id))
  );
}

function familyMembers(
  state: GameState,
  kind: FamilyKind,
  family: string,
): readonly { readonly id: string; readonly rarity: number }[] {
  const members = kind === 'gem' ? Object.values(state.gems) : Object.values(state.monsters);
  return members.filter((member) => member.family === family);
}

function withRevealed(state: GameState, kind: RevealKind, ids: readonly string[]): GameState {
  return { ...state, revealed: { ...state.revealed, [kind]: ids } };
}

export function reduceReveal(state: GameState, action: RevealAction): GameState {
  if (!REVEAL_KINDS.includes(action.kind)) {
    return state;
  }
  const current = state.revealed[action.kind];
  if (action.type === 'revealPiece') {
    if (
      !(action.id in itemsOf(state, action.kind)) ||
      current.includes(action.id) === action.shown
    ) {
      return state;
    }
    return withRevealed(
      state,
      action.kind,
      action.shown ? [...current, action.id] : current.filter((id) => id !== action.id),
    );
  }
  const families = action.kind === 'gem' ? state.gemFamilies : state.monsterFamilies;
  if (!(action.family in families) || !Number.isInteger(action.upTo)) {
    return state;
  }
  const added = familyMembers(state, action.kind, action.family)
    .filter((member) => member.rarity <= action.upTo && !current.includes(member.id))
    .map((member) => member.id);
  return added.length > 0 ? withRevealed(state, action.kind, [...current, ...added]) : state;
}
