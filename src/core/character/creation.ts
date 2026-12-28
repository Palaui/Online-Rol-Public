import type { Seat } from '../online/seats.ts';
import type { Character, GameState, Piece, WeaponPiece } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { mayRestyle } from './look.ts';

interface StartingWeapon {
  readonly weapon: string;
  readonly gems: readonly string[];
}

export interface Creation {
  readonly gems: readonly string[];
  readonly weapons: readonly StartingWeapon[];
}

export type CreationAction =
  | {
      readonly type: 'chooseStart';
      readonly character: string;
      readonly passives: readonly (string | null)[];
      readonly weapon: number | null;
    }
  | { readonly type: 'finishCreation'; readonly character: string }
  | { readonly type: 'sendToCreation'; readonly character: string }
  | { readonly type: 'resetCharacter'; readonly character: string }
  | { readonly type: 'admitCharacter'; readonly character: string }
  | { readonly type: 'admitEveryone' };

const STARTING_COIN: Piece = { kind: 'gem', gem: 'gem_money_copper' };

export interface StartChoice {
  readonly passives: readonly (string | null)[];
  readonly weapon: number | null;
}

export function startChoiceOf(creation: Creation, character: Character): StartChoice {
  const held = character.weapons[0];
  const weapon = held ? creation.weapons.findIndex((each) => each.weapon === held.weapon) : -1;
  return {
    passives: character.passives.map((piece) => piece?.gem ?? null),
    weapon: weapon < 0 ? null : weapon,
  };
}

export function isStartComplete(choice: StartChoice): boolean {
  return choice.weapon !== null && choice.passives.every((gem) => gem !== null);
}

export function isCreating(character: Character | undefined): boolean {
  return character?.creating === true;
}

export function isWaiting(character: Character | undefined): boolean {
  return character?.waiting === true && !isCreating(character);
}

export function waitingCharacters(state: GameState): Character[] {
  return Object.values(state.characters).filter(isWaiting);
}

function startingWeapon(
  state: GameState,
  creation: Creation,
  index: number | null,
): WeaponPiece | null | undefined {
  if (index === null) {
    return null;
  }
  const chosen = creation.weapons[index];
  const piece = chosen && newPieceFor(state, { kind: 'weapon', ...chosen });
  return piece?.kind === 'weapon' ? piece : undefined;
}

function chooseStart(
  state: GameState,
  creation: Creation,
  action: Extract<CreationAction, { type: 'chooseStart' }>,
): GameState {
  const character = state.characters[action.character];
  const weapon = startingWeapon(state, creation, action.weapon);
  const fits =
    character !== undefined &&
    isCreating(character) &&
    mayRestyle(state, character.id) &&
    weapon !== undefined &&
    (weapon === null || character.weapons.length > 0) &&
    action.passives.length === character.passives.length &&
    action.passives.every((gem) => gem === null || creation.gems.includes(gem));
  if (!fits) {
    return state;
  }
  const built: Character = {
    ...character,
    passives: action.passives.map((gem) => (gem === null ? null : { kind: 'gem', gem })),
    weapons: character.weapons.map((_, slot) => (slot === 0 ? weapon : null)),
  };
  return { ...state, characters: { ...state.characters, [character.id]: built } };
}

function finish(state: GameState, creation: Creation, id: string): GameState {
  const character = state.characters[id];
  if (
    !character ||
    !isCreating(character) ||
    !mayRestyle(state, id) ||
    !isStartComplete(startChoiceOf(creation, character))
  ) {
    return state;
  }
  const { creating: _, ...made } = character;
  const built = made.bank.every((piece) => piece === null)
    ? { ...made, bank: made.bank.map((piece, slot) => (slot === 0 ? STARTING_COIN : piece)) }
    : made;
  const waits = state.profile === 'player' && state.playMode === 'role';
  return {
    ...state,
    characters: { ...state.characters, [id]: waits ? { ...built, waiting: true } : built },
  };
}

function sendBack(state: GameState, id: string): GameState {
  const character = state.characters[id];
  return state.profile === 'master' && character && !isCreating(character)
    ? { ...state, characters: { ...state.characters, [id]: { ...character, creating: true } } }
    : state;
}

function reset(state: GameState, id: string): GameState {
  const character = state.characters[id];
  if (state.profile !== 'master' || !character) {
    return state;
  }
  const emptied: Character = {
    ...character,
    passives: character.passives.map(() => null),
    weapons: character.weapons.map(() => null),
    wounds: 0,
    creating: true,
  };
  return { ...state, characters: { ...state.characters, [id]: emptied } };
}

function admit(state: GameState, ids: readonly string[]): GameState {
  const admitted = ids.flatMap((id) => {
    const character = state.characters[id];
    if (!character || !isWaiting(character)) {
      return [];
    }
    const { waiting: _, ...inside } = character;
    return [[id, inside] as const];
  });
  return state.profile === 'master' && admitted.length > 0
    ? { ...state, characters: { ...state.characters, ...Object.fromEntries(admitted) } }
    : state;
}

export function reduceCreation(state: GameState, action: CreationAction): GameState {
  if (action.type === 'admitCharacter') {
    return admit(state, [action.character]);
  }
  if (action.type === 'admitEveryone') {
    return admit(
      state,
      waitingCharacters(state).map((character) => character.id),
    );
  }
  const { creation } = state;
  if (!creation) {
    return state;
  }
  switch (action.type) {
    case 'finishCreation':
      return finish(state, creation, action.character);
    case 'sendToCreation':
      return sendBack(state, action.character);
    case 'resetCharacter':
      return reset(state, action.character);
    case 'chooseStart':
      return chooseStart(state, creation, action);
  }
}

export function charactersToBuild(state: GameState, seat?: Seat): Character[] {
  const creating = Object.values(state.characters).filter(isCreating);
  const mine =
    state.playMode !== 'role'
      ? creating
      : state.profile === 'player'
        ? creating.filter((character) => character.id === state.selected)
        : creating.filter((character) => character.player === undefined);
  const free = (character: Character) => character.player === undefined;
  return mine.filter(
    (character) =>
      !seat ||
      (seat.role === 'master' && state.playMode === 'videogame' && free(character)) ||
      (seat.role === 'player' &&
        (character.player === seat.login || (state.playMode === 'videogame' && free(character)))),
  );
}
