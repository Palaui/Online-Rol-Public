import { healthOf, partyHealth, withFallenStanding } from '../character/health.ts';
import type { Tile } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';
import { withPartyRested } from '../world/rests.ts';
import type { BotStyle } from './bot.ts';
import { playFight } from './difficulty.ts';

export interface DungeonStep {
  readonly map: string;
  readonly restAfter?: boolean;
  readonly partyAt?: Tile;
}

interface DungeonRun {
  readonly cleared: boolean;
  readonly rooms: number;
  readonly state: GameState;
}

export interface DungeonOdds {
  readonly clearRate: number;
  readonly rooms: number;
  readonly reached: readonly number[];
}

function standing(state: GameState, characters: readonly string[]): string[] {
  return characters.filter((id) => {
    const character = state.characters[id];
    return character !== undefined && healthOf(state, character).current > 0;
  });
}

const WORN_SHARE = 0.5;

function isWorn(state: GameState, characters: readonly string[]): boolean {
  const health = partyHealth(state, characters);
  return health.current < health.most * WORN_SHARE;
}

export function runDungeon(
  start: GameState,
  characters: readonly string[],
  steps: readonly DungeonStep[],
  random: () => number,
  style?: BotStyle,
): DungeonRun {
  let state = start;
  let rested = false;
  const fixedRest = steps.some((step) => step.restAfter);
  for (const [index, step] of steps.entries()) {
    const party = standing(state, characters);
    const played =
      party.length > 0
        ? playFight(
            state,
            {
              map: step.map,
              characters: party,
              monsters: [],
              simulated: true,
              ...(step.partyAt ? { partyAt: step.partyAt } : {}),
              ...(style ? { style } : {}),
            },
            random,
          )
        : null;
    if (!played?.outcome.won) {
      return { cleared: false, rooms: index, state };
    }
    state = withFallenStanding({ ...played.state, fight: null }, characters);
    const last = index === steps.length - 1;
    const restHere = fixedRest
      ? step.restAfter === true
      : !rested && !last && isWorn(state, characters);
    if (restHere && !rested) {
      state = withPartyRested(state, 'short');
      rested = true;
    }
  }
  return { cleared: true, rooms: steps.length, state };
}

export function estimateDungeon(
  start: GameState,
  characters: readonly string[],
  steps: readonly DungeonStep[],
  random: () => number,
  runs: number,
  style?: BotStyle,
): DungeonOdds {
  const results = Array.from({ length: runs }, () =>
    runDungeon(start, characters, steps, random, style),
  );
  const reached = steps.map(
    (_, index) => results.filter((run) => run.rooms > index).length / Math.max(1, runs),
  );
  return {
    clearRate: results.filter((run) => run.cleared).length / Math.max(1, runs),
    rooms: results.reduce((sum, run) => sum + run.rooms, 0) / Math.max(1, runs),
    reached,
  };
}
