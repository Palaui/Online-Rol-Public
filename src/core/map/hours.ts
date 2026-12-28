import type { GameState } from '../state/gameState.ts';
import { fitsDayPart } from '../world/sun.ts';
import type { BattleMap } from './battleMap.ts';
import type { Person } from './people.ts';

function isAbout(state: GameState, person: Person): boolean {
  return fitsDayPart(person.hours ?? 'any', state.journey.time);
}

export function peopleAbout(state: GameState, people: readonly Person[]): Person[] {
  return people.filter((person) => isAbout(state, person));
}

export function mapAtHour(state: GameState, map: BattleMap): BattleMap {
  const people = peopleAbout(state, map.people);
  return people.length === map.people.length ? map : { ...map, people };
}
