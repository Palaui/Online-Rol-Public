import { healthOf } from '../character/health.ts';
import { isDown } from '../fight/fight.ts';
import { withUsesRestored } from '../fight/uses.ts';
import type { RestKind } from '../gems/gems.ts';
import { inRestRoom } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';
import { fightsOn } from '../state/roam.ts';
import { inDungeonMaps } from './dungeonMaps.ts';
import type { PlaceKind } from './places.ts';

export const SHORT_REST_MINUTES = 60;
export const LONG_REST_MINUTES = 13 * 60;
const SAFE_PLACES: readonly PlaceKind[] = ['city', 'village', 'temple', 'camp'];

export type RestProblem =
  | 'fighting'
  | 'nowhere'
  | 'already_rested'
  | 'unsafe'
  | 'dungeon'
  | 'no_rest_room'
  | 'room_used';

function inDungeon(state: GameState): boolean {
  const fight = state.fight;
  return fight?.exploring === true && fightsOn(state, fight.map) && inDungeonMaps(state, fight.map);
}

function partyInRestRoom(state: GameState): boolean {
  const fight = state.fight;
  const map = fight ? state.maps[fight.map] : undefined;
  const party = (fight?.fighters ?? []).filter(
    (each) => each.side === 'party' && !isDown(state, each),
  );
  return map !== undefined && party.length > 0 && party.every((each) => inRestRoom(map, each.tile));
}

export function campKit(state: GameState): { character: string; slot: number } | null {
  for (const character of Object.values(state.characters)) {
    const slot = character.bank.findIndex((piece) => {
      const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
      const cast = gem?.type === 'consumable' && gem.casts ? state.gems[gem.casts] : undefined;
      return cast?.skill.effect === 'camp';
    });
    if (slot >= 0) {
      return { character: character.id, slot };
    }
  }
  return null;
}

export function isSafe(state: GameState): boolean {
  const place = state.journey.place === null ? undefined : state.places[state.journey.place];
  return place !== undefined && SAFE_PLACES.includes(place.kind);
}

export function restProblem(state: GameState, rest: RestKind, force: boolean): RestProblem | null {
  const place = state.journey.place === null ? undefined : state.places[state.journey.place];
  if (state.fight && !state.fight.exploring) {
    return 'fighting';
  }
  if (inDungeon(state)) {
    if (rest === 'long') {
      return 'dungeon';
    }
    if (!partyInRestRoom(state)) {
      return 'no_rest_room';
    }
    return state.fight?.restRooms?.includes(state.fight.map) ? 'room_used' : null;
  }
  if (!place) {
    return 'nowhere';
  }
  if (rest === 'short') {
    return state.journey.shortRests.includes(place.id) ? 'already_rested' : null;
  }
  return force || isSafe(state) || campKit(state) !== null ? null : 'unsafe';
}

function withoutPiece(state: GameState, id: string, slot: number): GameState {
  const character = state.characters[id];
  if (!character) {
    return state;
  }
  const bank = character.bank.map((piece, at) => (at === slot ? null : piece));
  return { ...state, characters: { ...state.characters, [id]: { ...character, bank } } };
}

function healed(state: GameState, rest: RestKind): GameState['characters'] {
  return Object.fromEntries(
    Object.entries(state.characters).map(([id, character]) => {
      const { most } = healthOf(state, character);
      if (rest === 'short') {
        return [id, { ...character, wounds: Math.max(0, character.wounds - Math.ceil(most / 2)) }];
      }
      const { rested: _, ...awake } = character;
      return [id, { ...awake, wounds: 0 }];
    }),
  );
}

export function withPartyRested(state: GameState, rest: RestKind): GameState {
  return withUsesRestored({ ...state, characters: healed(state, rest) }, rest);
}

export function withRest(state: GameState, rest: RestKind, force: boolean): GameState {
  const place = state.journey.place;
  if (restProblem(state, rest, force) !== null || place === null) {
    return state;
  }
  const kit = rest === 'long' && !force && !isSafe(state) ? campKit(state) : null;
  const camped = kit ? withoutPiece(state, kit.character, kit.slot) : state;
  const rested = withPartyRested(camped, rest);
  if (inDungeon(state) && rested.fight) {
    return {
      ...rested,
      fight: {
        ...rested.fight,
        restRooms: [...(rested.fight.restRooms ?? []), rested.fight.map],
      },
      journey: { ...state.journey, time: state.journey.time + SHORT_REST_MINUTES },
    };
  }
  return {
    ...rested,
    journey: {
      ...state.journey,
      time: state.journey.time + (rest === 'long' ? LONG_REST_MINUTES : SHORT_REST_MINUTES),
      shortRests: rest === 'long' ? [] : [...state.journey.shortRests, place],
    },
  };
}
