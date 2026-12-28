import { type DraftProblem, nameProblems, nextId } from '../gems/editing.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { DEFAULT_LOOK, faceOf, type Look, lookOf, styleExists, withoutFacePart } from './look.ts';

export type LookDraft = Omit<Look, 'id'>;

export type LookAction =
  | { readonly type: 'saveLook'; readonly look: LookDraft; readonly id?: string }
  | { readonly type: 'deleteLook'; readonly id: string }
  | {
      readonly type: 'grantLook';
      readonly character: string;
      readonly look: string;
      readonly owned: boolean;
    };

export function lookProblems(state: GameState, draft: LookDraft): DraftProblem[] {
  const reward = draft.reward;
  const rewardKnown =
    reward === null ||
    (reward.kind === 'monster'
      ? reward.id in state.monsters
      : reward.kind === 'place'
        ? reward.id in state.places
        : Object.values(state.maps).some((map) =>
            map.people.some((person) =>
              (person.challenges ?? []).some((challenge) => challenge.id === reward.id),
            ),
          ));
  return [
    ...nameProblems(draft.name),
    ...(styleExists(draft.kind, draft.style) ? [] : ['unknown_type' as const]),
    ...(rewardKnown ? [] : ['value_out_of_range' as const]),
  ];
}

function withLookTaken(character: Character, look: Look): Character {
  if (look.kind === 'room') {
    const { room: _, ...plain } = character;
    return character.room === look.style ? plain : character;
  }
  const worn = lookOf(character);
  if (look.kind === 'face') {
    const face = faceOf(look.style);
    const portrait = worn.portrait;
    return face && portrait?.kind === 'person' && portrait[face.part] === face.option
      ? {
          ...character,
          look: { ...worn, portrait: withoutFacePart(portrait, face.part, character.name) },
        }
      : character;
  }
  return character.look && worn[look.kind] === look.style
    ? { ...character, look: { ...worn, [look.kind]: DEFAULT_LOOK[look.kind] } }
    : character;
}

function withoutLook(state: GameState, id: string): GameState {
  const looks = Object.fromEntries(Object.entries(state.looks).filter(([key]) => key !== id));
  const trimmed: GameState = {
    ...state,
    looks,
    maps: Object.fromEntries(
      Object.entries(state.maps).map(([key, map]) => [
        key,
        {
          ...map,
          vendors: map.vendors.map((vendor) => ({
            ...vendor,
            stock: vendor.stock.filter(
              (item) => item.piece.kind !== 'look' || item.piece.look !== id,
            ),
          })),
        },
      ]),
    ),
  };
  return {
    ...trimmed,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([key, character]) => {
        const look = state.looks[id];
        if (!look || !character.owned?.includes(id)) {
          return [key, character];
        }
        const owned = character.owned.filter((each) => each !== id);
        return [key, withLookTaken({ ...character, owned }, look)];
      }),
    ),
  };
}

function granted(state: GameState, id: string, look: string, owned: boolean): GameState {
  const character = state.characters[id];
  const given = state.looks[look];
  const had = character?.owned?.includes(look) ?? false;
  if (!character || !given || had === owned) {
    return state;
  }
  const changed = owned
    ? { ...character, owned: [...(character.owned ?? []), look] }
    : withLookTaken(
        { ...character, owned: (character.owned ?? []).filter((each) => each !== look) },
        given,
      );
  return { ...state, characters: { ...state.characters, [id]: changed } };
}

export function reduceLooks(state: GameState, action: LookAction): GameState {
  if (state.profile !== 'master') {
    return state;
  }
  if (action.type === 'deleteLook') {
    return action.id in state.looks ? withoutLook(state, action.id) : state;
  }
  if (action.type === 'grantLook') {
    return granted(state, action.character, action.look, action.owned);
  }
  if (lookProblems(state, action.look).length > 0) {
    return state;
  }
  const id = action.id ?? nextId(state.looks, 'look');
  if (action.id !== undefined && !(action.id in state.looks)) {
    return state;
  }
  return {
    ...state,
    looks: { ...state.looks, [id]: { ...action.look, name: action.look.name.trim(), id } },
  };
}
