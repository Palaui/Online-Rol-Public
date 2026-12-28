import { partyHealth } from '../character/health.ts';
import { rollCheck } from '../dice/dice.ts';
import { canWalk, type Tile, terrainAt, tileKey } from '../map/battleMap.ts';
import { distance } from '../map/pathing.ts';
import type { MonsterGroup } from '../state/fightOpening.ts';
import type { GameState } from '../state/gameState.ts';
import { reduce, reduceSimulated } from '../state/reduce.ts';
import { type BotStyle, isBackline, planTurn } from './bot.ts';
import {
  currentFighter,
  type Fight,
  type Fighter,
  fighterHealth,
  isDown,
  isHidden,
  takenTiles,
  WAITING_FOR_INITIATIVE,
} from './fight.ts';

export const SIMULATED_FIGHTS = 200;
const LONGEST_SIMULATED_FIGHT = 30;
const EASY_WINS = 0.95;
const EASY_FALL_CHANCE = 0.1;
const NORMAL_FALL_CHANCE = 0.5;
const NORMAL_WINS = 0.8;
const HARD_WINS = 0.5;
const MOST_ACTIONS_PER_ROUND_SHARE = 4;

export type Rating = 'easy' | 'normal' | 'hard' | 'deadly';

interface FightSetup {
  readonly map: string;
  readonly characters: readonly string[];
  readonly monsters: readonly MonsterGroup[];
  readonly partyAt?: Tile;
  readonly style?: BotStyle;
  readonly simulated?: boolean;
}

export interface Outcome {
  readonly won: boolean;
  readonly rounds: number;
  readonly healthLost: number;
  readonly fallen: number;
  readonly partySize: number;
}

export interface Difficulty {
  readonly rating: Rating;
  readonly winRate: number;
  readonly rounds: number;
  readonly healthLost: number;
  readonly fallen: number;
  readonly partySize: number;
  readonly fallChance: number;
}

function marchOrder(state: GameState, a: Fighter, b: Fighter): number {
  const back = (fighter: Fighter) => (isBackline(state, fighter) ? 0 : 1);
  return back(a) - back(b) || fighterHealth(state, a).most - fighterHealth(state, b).most;
}

export function withPartyAt(state: GameState, at: Tile): GameState {
  const map = state.fight && state.maps[state.fight.map];
  if (!map || !state.fight) {
    return state;
  }
  const exits = new Set(map.exits.map((exit) => tileKey(exit.tile)));
  const near = Array.from({ length: map.width * map.height }, (_, index) => ({
    x: index % map.width,
    y: Math.floor(index / map.width),
  }))
    .filter((tile) => canWalk(terrainAt(map, tile)) && !exits.has(tileKey(tile)))
    .sort((a, b) => distance(a, at) - distance(b, at));
  return state.fight.fighters
    .filter((fighter) => fighter.side === 'party')
    .sort((a, b) => marchOrder(state, a, b))
    .reduce((placed, fighter) => {
      const taken = placed.fight ? takenTiles(placed, placed.fight, fighter.id) : new Set();
      const to = near.find((tile) => !taken.has(tileKey(tile)));
      return to
        ? reduce(placed, { type: 'moveFighter', fighter: fighter.id, to, free: true })
        : placed;
    }, state);
}

export function arrivalOf(state: GameState, mapId: string): Tile | undefined {
  const map = state.maps[mapId];
  const own = Object.values(state.places).some((place) => place.maps.includes(mapId));
  return own || !map
    ? undefined
    : map.exits.find((exit) => exit.to !== null && exit.to in state.maps)?.tile;
}

function sideDown(state: GameState, fight: Fight, side: 'party' | 'foes'): boolean {
  return fight.fighters
    .filter((fighter) => fighter.side === side)
    .every((each) => isDown(state, each));
}

export function wonBy(state: GameState, fight: Fight): boolean {
  const party = fight.fighters.filter((fighter) => fighter.side === 'party');
  const foesStanding = fight.fighters.filter(
    (fighter) => fighter.side === 'foes' && !isDown(state, fighter),
  );
  return !sideDown(state, fight, 'party') && foesStanding.every(isHidden) && party.length > 0;
}

interface PlayedFight {
  readonly state: GameState;
  readonly outcome: Outcome;
}

export function simulateFight(
  start: GameState,
  setup: FightSetup,
  random: () => number,
): Outcome | null {
  return playFight(start, { ...setup, simulated: true }, random)?.outcome ?? null;
}

export function playFight(
  start: GameState,
  setup: FightSetup,
  random: () => number,
): PlayedFight | null {
  const advance = setup.simulated ? reduceSimulated : reduce;
  let state = advance(
    { ...start, profile: 'master', fight: null, rolls: [] },
    {
      type: 'startFight',
      map: setup.map,
      characters: setup.characters,
      monsters: setup.monsters,
    },
  );
  if (!state.fight) {
    return null;
  }
  const arrival = setup.partyAt ?? arrivalOf(start, setup.map);
  if (arrival) {
    state = withPartyAt(state, arrival);
  }
  const before = partyHealth(state, setup.characters);
  const actionLimit =
    LONGEST_SIMULATED_FIGHT * (state.fight?.fighters.length ?? 0) * MOST_ACTIONS_PER_ROUND_SHARE;
  for (let step = 0; step < actionLimit; step += 1) {
    const fight: Fight | null = state.fight;
    const map = fight && state.maps[fight.map];
    if (!fight || !map || sideDown(state, fight, 'party') || sideDown(state, fight, 'foes')) {
      break;
    }
    if (fight.round > LONGEST_SIMULATED_FIGHT) {
      break;
    }
    if (fight.turn === WAITING_FOR_INITIATIVE) {
      const faces = Object.fromEntries(
        fight.fighters
          .filter((fighter) => !isDown(state, fighter))
          .map((fighter) => [fighter.id, rollCheck(random)]),
      );
      state = advance(state, { type: 'rollInitiative', faces, at: 0, reason: '' });
      continue;
    }
    const fighter = currentFighter(fight);
    const plan = planTurn(state, fight, map, setup.style);
    const move = (now: GameState) =>
      fighter && plan.move
        ? advance(now, {
            type: 'moveFighter',
            fighter: fighter.id,
            to: plan.move,
            free: false,
          })
        : now;
    const act = (now: GameState) =>
      fighter && plan.attack && now.fight
        ? advance(now, {
            type: 'attack',
            fighter: fighter.id,
            choice: plan.attack.choice,
            target: plan.attack.target,
            face: rollCheck(random),
            at: 0,
            reason: '',
          })
        : now;
    state = plan.actsFirst ? move(act(state)) : act(move(state));
    if (fighter && plan.disarm) {
      state = advance(state, { type: 'disarmTrap', fighter: fighter.id, tile: plan.disarm });
    }
    if (fighter && plan.device) {
      state = advance(state, {
        type: 'useDevice',
        fighter: fighter.id,
        device: plan.device,
      });
    }
    if (fighter && plan.facing) {
      state = advance(state, {
        type: 'turnFighter',
        fighter: fighter.id,
        facing: plan.facing,
      });
    }
    state = advance(state, { type: 'endTurn' });
  }
  const fight = state.fight;
  if (!fight) {
    return null;
  }
  const after = partyHealth(state, setup.characters);
  const party = fight.fighters.filter((fighter) => fighter.side === 'party');
  const fallen = party.filter((fighter) => isDown(state, fighter)).length;
  return {
    state,
    outcome: {
      won: wonBy(state, fight),
      rounds: Math.min(fight.round, LONGEST_SIMULATED_FIGHT),
      healthLost: before.most === 0 ? 0 : (before.current - after.current) / before.most,
      fallen,
      partySize: party.length,
    },
  };
}

export function rate(winRate: number, fallChance: number): Rating {
  if (winRate >= EASY_WINS && fallChance < EASY_FALL_CHANCE) {
    return 'easy';
  }
  if (winRate >= NORMAL_WINS && fallChance < NORMAL_FALL_CHANCE) {
    return 'normal';
  }
  return winRate >= HARD_WINS ? 'hard' : 'deadly';
}

export function summarize(outcomes: readonly Outcome[]): Difficulty | null {
  if (outcomes.length === 0) {
    return null;
  }
  const average = (pick: (outcome: Outcome) => number) =>
    outcomes.reduce((sum, outcome) => sum + pick(outcome), 0) / outcomes.length;
  const winRate = average((outcome) => (outcome.won ? 1 : 0));
  const fallen = average((outcome) => outcome.fallen);
  const partySize = outcomes[0]?.partySize ?? 0;
  const fallChance = average((outcome) => (outcome.fallen > 0 ? 1 : 0));
  return {
    rating: rate(winRate, fallChance),
    winRate,
    rounds: average((outcome) => outcome.rounds),
    healthLost: average((outcome) => outcome.healthLost),
    fallen,
    partySize,
    fallChance,
  };
}

export function estimateDifficulty(
  state: GameState,
  setup: FightSetup,
  random: () => number,
  runs = SIMULATED_FIGHTS,
): Difficulty | null {
  const outcomes: Outcome[] = [];
  for (let run = 0; run < runs; run += 1) {
    const outcome = simulateFight(state, setup, random);
    if (!outcome) {
      return null;
    }
    outcomes.push(outcome);
  }
  return summarize(outcomes);
}
