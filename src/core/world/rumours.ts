import type { GameState } from '../state/gameState.ts';

const RUMOUR_TOPICS = ['monsterFamily', 'place'] as const;
export type RumourTopic = (typeof RUMOUR_TOPICS)[number];

export function rumourExists(state: GameState, about: RumourTopic, id: string): boolean {
  return about === 'place' ? id in state.places : id in state.monsterFamilies;
}

export function rumourKnown(state: GameState, about: RumourTopic, id: string): boolean {
  if (about === 'place') {
    return state.places[id]?.discovered === true;
  }
  return Object.values(state.monsters)
    .filter((monster) => monster.family === id)
    .every((monster) => state.revealed.monster.includes(monster.id));
}

export function withRumour(state: GameState, about: RumourTopic, id: string): GameState {
  const place = state.places[id];
  if (about === 'place') {
    return place
      ? { ...state, places: { ...state.places, [id]: { ...place, discovered: true } } }
      : state;
  }
  const members = Object.values(state.monsters)
    .filter((monster) => monster.family === id && !state.revealed.monster.includes(monster.id))
    .map((monster) => monster.id);
  return {
    ...state,
    revealed: { ...state.revealed, monster: [...state.revealed.monster, ...members] },
  };
}

type Rumour = { readonly about: RumourTopic; readonly id: string };

export function untoldRumours(state: GameState): Rumour[] {
  const places = Object.values(state.places)
    .filter((place) => !place.discovered)
    .map((place): Rumour => ({ about: 'place', id: place.id }));
  const families = Object.values(state.monsterFamilies)
    .filter((family) =>
      Object.values(state.monsters).some(
        (monster) => monster.family === family.id && !state.revealed.monster.includes(monster.id),
      ),
    )
    .map((family): Rumour => ({ about: 'monsterFamily', id: family.id }));
  return [...places, ...families].sort((a, b) => a.id.localeCompare(b.id));
}
