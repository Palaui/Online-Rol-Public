import { healthOf, STANDING_UP_HEALTH } from '../character/health.ts';
import { fightResult, partyCharacters } from '../fight/fight.ts';
import { hash } from '../noise.ts';
import { promptsOf, withPrompt } from '../quests/prompts.ts';
import { coinValue, pay } from '../shops/shops.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { adviceAfterWipe } from '../tutorial/advice.ts';
import type { Place, PlaceKind } from './places.ts';
import { MINUTES_PER_HOUR } from './travelTime.ts';

const SAFE_KINDS: readonly PlaceKind[] = ['city', 'village', 'temple', 'camp', 'anchor'];
const COIN_SHARE_LOST = 0.25;
const HOURS_LOST = 12;
const PROMPT = 'wipe';
const SALT = 29;

function isSafePlace(place: Place | undefined): boolean {
  return place !== undefined && (SAFE_KINDS.includes(place.kind) || place.sign === 'refuge');
}

function nearestSafePlace(state: GameState): string | null {
  const here = state.journey.place ? state.places[state.journey.place] : undefined;
  if (!here) {
    return state.journey.place;
  }
  const safe = Object.values(state.places)
    .filter((place) => place.discovered && isSafePlace(place))
    .sort(
      (a, b) =>
        Math.hypot(a.tile.x - here.tile.x, a.tile.y - here.tile.y) -
        Math.hypot(b.tile.x - here.tile.x, b.tile.y - here.tile.y),
    );
  return safe[0]?.id ?? state.journey.place;
}

export function safePlaceOf(state: GameState): string | null {
  const remembered = state.journey.lastSafe;
  return remembered && remembered in state.places ? remembered : nearestSafePlace(state);
}

export function withSafePlaceRemembered(before: GameState, after: GameState): GameState {
  const place = after.journey.place;
  if (
    place === null ||
    place === before.journey.place ||
    place === after.journey.lastSafe ||
    !isSafePlace(after.places[place])
  ) {
    return after;
  }
  return { ...after, journey: { ...after.journey, lastSafe: place } };
}

function coinsLost(state: GameState, character: Character): Character {
  const carried = character.bank.reduce((sum, piece) => sum + coinValue(state, piece), 0);
  for (let loss = Math.floor(carried * COIN_SHARE_LOST); loss > 0; loss -= 1) {
    const paid = pay(state, character.bank, loss);
    if ('bank' in paid) {
      return { ...character, bank: paid.bank };
    }
  }
  return character;
}

function passiveLost(state: GameState, character: Character, order: number): Character {
  const equipped = character.passives.flatMap((piece, slot) => (piece ? [slot] : []));
  if (equipped.length === 0) {
    return character;
  }
  const pick = hash(state.journey.time, order, SALT);
  const slot = equipped[Math.floor(pick * equipped.length)] ?? equipped[0];
  return {
    ...character,
    passives: character.passives.map((piece, index) => (index === slot ? null : piece)),
  };
}

function wokenUp(state: GameState, character: Character): Character {
  return {
    ...character,
    wounds: Math.max(0, healthOf(state, character).most - STANDING_UP_HEALTH),
  };
}

export function withPartyWiped(
  state: GameState,
  party: readonly string[],
  map: string | null = null,
): GameState {
  const characters = { ...state.characters };
  party.forEach((id, order) => {
    const character = characters[id];
    if (character) {
      characters[id] = wokenUp(state, passiveLost(state, coinsLost(state, character), order));
    }
  });
  const place = safePlaceOf(state);
  return {
    ...state,
    advice: adviceAfterWipe({ ...state, characters }, party, map),
    characters,
    fight: null,
    journey: {
      ...state.journey,
      place,
      time: state.journey.time + HOURS_LOST * MINUTES_PER_HOUR,
    },
  };
}

export function withWipeAfterLoss(before: GameState, after: GameState): GameState {
  const fight = before.fight;
  const party = before.fight ? partyCharacters(before.fight) : [];
  if (
    !fight ||
    after.fight !== null ||
    party.length === 0 ||
    fight.practice !== undefined ||
    fightResult(before, fight) !== 'lost'
  ) {
    return after;
  }
  return after.playMode === 'videogame'
    ? withPartyWiped(after, party, fight.map)
    : withPrompt(after, { id: PROMPT, kind: 'wipe', party, map: fight.map });
}

export function answerWipePrompt(state: GameState, id: string, accept: boolean): GameState | null {
  const prompt = promptsOf(state).find((each) => each.id === id);
  if (prompt?.kind !== 'wipe') {
    return null;
  }
  if (state.profile !== 'master') {
    return state;
  }
  const answered = { ...state, prompts: promptsOf(state).filter((each) => each.id !== id) };
  return accept && state.fight === null
    ? withPartyWiped(answered, prompt.party, prompt.map ?? null)
    : answered;
}
