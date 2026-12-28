import { exploredMap, personWithin } from '../fight/reach.ts';
import type { Person } from '../map/people.ts';
import { pay, type Trade } from '../shops/shops.ts';
import type { Character, GameState, Piece, WeaponPiece } from './gameState.ts';

export interface FixedGemRef {
  readonly area: 'weapons' | 'bank';
  readonly index: number;
  readonly gem: number;
}

export type JewellerAction = {
  readonly type: 'unfixGem';
  readonly character: string;
  readonly person: string;
  readonly from: FixedGemRef;
};

const UNFIX_PRICE_BASE = 2;

export function jewellerWithin(state: GameState, character: string, person: string): Person | null {
  return personWithin(state, character, person, (found) => found.unfixes);
}

const RENT_PRICES: Readonly<Record<number, number>> = { 2: 0, 3: 1, 4: 2 };

export function rentPrice(copies: number): number | null {
  return RENT_PRICES[copies] ?? null;
}

export function jewellerNear(state: GameState, character: string): Person | null {
  return (
    exploredMap(state)?.people.find(
      (person) => person.unfixes && jewellerWithin(state, character, person.id) !== null,
    ) ?? null
  );
}

export function withRentedDevice(
  state: GameState,
  character: string,
  person: string,
  copies: number | null,
  run: (rented: GameState) => GameState,
): GameState {
  const being = state.characters[character];
  const price = copies === null ? null : rentPrice(copies);
  if (!being || copies === null || price === null || !jewellerWithin(state, character, person)) {
    return state;
  }
  const trade: Trade = pay(state, being.bank, price);
  if (!('bank' in trade)) {
    return state;
  }
  const rented = {
    ...state,
    devices: [...state.devices, copies],
    characters: { ...state.characters, [character]: { ...being, bank: trade.bank } },
  };
  const done = run(rented);
  return done === rented ? state : { ...done, devices: state.devices };
}

export function weaponAt(character: Character, ref: FixedGemRef): WeaponPiece | null {
  const piece = (ref.area === 'weapons' ? character.weapons : character.bank)[ref.index];
  return piece?.kind === 'weapon' ? piece : null;
}

export function fixedGems(state: GameState, character: Character): FixedGemRef[] {
  const refs = (area: FixedGemRef['area'], pieces: readonly (Piece | null)[]) =>
    pieces.flatMap((piece, index) =>
      piece?.kind === 'weapon'
        ? piece.gems.flatMap((gem, slot) =>
            gem && state.gems[gem.gem]?.extractable === false && !state.gems[gem.gem]?.bound
              ? [{ area, index, gem: slot }]
              : [],
          )
        : [],
    );
  return [...refs('weapons', character.weapons), ...refs('bank', character.bank)];
}

export function unfixPrice(state: GameState, character: Character, ref: FixedGemRef): number {
  const gem = weaponAt(character, ref)?.gems[ref.gem];
  const rarity = gem ? (state.gems[gem.gem]?.rarity ?? 0) : 0;
  return UNFIX_PRICE_BASE ** (rarity + 1);
}

export function withoutGem(character: Character, ref: FixedGemRef): Character {
  const strip = (piece: Piece | null, index: number): Piece | null =>
    index === ref.index && piece?.kind === 'weapon'
      ? { ...piece, gems: piece.gems.map((gem, slot) => (slot === ref.gem ? null : gem)) }
      : piece;
  return ref.area === 'weapons'
    ? { ...character, weapons: character.weapons.map(strip) as Character['weapons'] }
    : { ...character, bank: character.bank.map(strip) };
}

export function unfixing(state: GameState, action: JewellerAction): Trade | null {
  const jeweller = jewellerWithin(state, action.character, action.person);
  const being = state.characters[action.character];
  const gem = being ? weaponAt(being, action.from)?.gems[action.from.gem] : undefined;
  const kind = gem ? state.gems[gem.gem] : undefined;
  if (!jeweller || !being || !gem || kind?.extractable !== false || kind.bound) {
    return null;
  }
  const stripped = withoutGem(being, action.from);
  const paid = pay(state, stripped.bank, unfixPrice(state, being, action.from));
  if (!('bank' in paid)) {
    return paid;
  }
  const free = paid.bank.indexOf(null);
  return free < 0
    ? { problem: 'no_room' }
    : { bank: paid.bank.map((piece, slot) => (slot === free ? gem : piece)) };
}

export function reduceJewellers(state: GameState, action: JewellerAction): GameState {
  const trade = unfixing(state, action);
  const being = state.characters[action.character];
  if (!trade || !('bank' in trade) || !being) {
    return state;
  }
  const stripped = withoutGem(being, action.from);
  return {
    ...state,
    characters: { ...state.characters, [being.id]: { ...stripped, bank: trade.bank } },
  };
}
