import { isPortrait, type Portrait } from '../character/portrait.ts';
import type { GameState } from '../state/gameState.ts';
import { type Topic, topicsFit } from '../talk/topics.ts';
import type { DayPart } from '../world/sun.ts';
import type { Tile } from './battleMap.ts';
import { type ArenaChallenge, challengesFit } from './challenges.ts';

export const PERSON_TRADES = [
  'villager',
  'shepherd',
  'carter',
  'priest',
  'hermit',
  'mayor',
  'agent',
  'jeweller',
  'healer',
  'guard',
  'miner',
  'hunter',
  'smith',
  'farmer',
  'innkeeper',
  'board',
  'banker',
] as const;
export type PersonTrade = (typeof PERSON_TRADES)[number];

export function isPersonTrade(value: unknown): value is PersonTrade {
  return PERSON_TRADES.includes(value as PersonTrade);
}

export function personOn(state: GameState, map: string, person: string): Person | undefined {
  return state.maps[map]?.people.find((each) => each.id === person);
}

export function tradeOf(person: Person): PersonTrade {
  return person.trade ?? 'villager';
}

export type LaterLine =
  | { readonly decision: string; readonly option: string; readonly says: string }
  | { readonly quest: string; readonly step?: string; readonly says: string };

export type QuestHolds = (quest: string, step?: string) => boolean;

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly tile: Tile;
  readonly note: string;
  readonly healPrice: number;
  readonly unfixes: boolean;
  readonly exchanges?: true;
  readonly trade?: PersonTrade;
  readonly says?: string;
  readonly waits?: string;
  readonly later?: readonly LaterLine[];
  readonly reveals?: readonly string[];
  readonly challenges?: readonly ArenaChallenge[];
  readonly topics?: readonly Topic[];
  readonly hours?: DayPart;
  readonly portrait?: Portrait;
}

export const LONGEST_PERSON_NAME = 30;
export const LONGEST_PERSON_NOTE = 1000;
export const LONGEST_SAYING = 400;
export const HIGHEST_HEAL_PRICE = 99;
const MOST_REVEALED = 12;
export const MOST_LATER_LINES = 8;

export function laterLinesFit(lines: readonly LaterLine[]): boolean {
  return (
    Array.isArray(lines) &&
    lines.length <= MOST_LATER_LINES &&
    lines.every((line) => {
      const loose = (line ?? {}) as Record<string, unknown>;
      const when =
        typeof loose.decision === 'string'
          ? typeof loose.option === 'string' && loose.quest === undefined
          : typeof loose.quest === 'string' &&
            (loose.step === undefined || typeof loose.step === 'string');
      return (
        when &&
        typeof loose.says === 'string' &&
        loose.says.trim().length > 0 &&
        loose.says.length <= LONGEST_SAYING
      );
    })
  );
}

export function laterSaying(
  state: GameState,
  person: Person,
  holds: QuestHolds = () => false,
): string | undefined {
  return person.later?.find((line) => {
    if ('quest' in line) {
      return holds(line.quest, line.step);
    }
    const decision = state.decisions[line.decision];
    return decision?.status === 'closed' && decision.chosen === line.option;
  })?.says;
}

export function personFits(person: Person): boolean {
  const name = person.name.trim();
  return (
    name.length > 0 &&
    name.length <= LONGEST_PERSON_NAME &&
    person.note.length <= LONGEST_PERSON_NOTE &&
    Number.isInteger(person.healPrice) &&
    person.healPrice >= 0 &&
    person.healPrice <= HIGHEST_HEAL_PRICE &&
    (person.trade === undefined || isPersonTrade(person.trade)) &&
    (person.says === undefined || person.says.length <= LONGEST_SAYING) &&
    (person.waits === undefined || person.waits.length <= LONGEST_SAYING) &&
    (person.later === undefined || laterLinesFit(person.later)) &&
    (person.reveals === undefined ||
      (person.reveals.length <= MOST_REVEALED &&
        person.reveals.every((place) => typeof place === 'string'))) &&
    (person.challenges === undefined || challengesFit(person.challenges)) &&
    (person.topics === undefined || topicsFit(person.topics)) &&
    (person.exchanges === undefined || person.exchanges === true) &&
    (person.portrait === undefined || isPortrait(person.portrait))
  );
}
