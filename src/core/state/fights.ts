import { withFallenStanding, withMealsEaten } from '../character/health.ts';
import { type Roll, rollFits, withRoll } from '../dice/dice.ts';
import type { AttackChoice } from '../fight/attackChoices.ts';
import { templatesOf } from '../fight/boss.ts';
import {
  awake,
  currentFighter,
  type Facing,
  type Fighter,
  fighterTiles,
  fightResult,
  foesLeft,
  isDown,
  isHidden,
  isResting,
  partyCharacters,
  WAITING_FOR_INITIATIVE,
  withEncounter,
  withShown,
} from '../fight/fight.ts';
import { withoutGround } from '../fight/ground.ts';
import { withoutFightUses } from '../fight/uses.ts';
import type { Tile } from '../map/battleMap.ts';
import { isFoggy, sightFrom, withExplored } from '../map/fog.ts';
import { mapSeenBy, PARTY } from '../map/secrets.ts';
import { withBeaten, withMapWon } from '../world/progress.ts';
import type { NewPiece } from './actions.ts';
import { closeChallenge } from './arena.ts';
import { attack } from './fightAttacks.ts';
import { useDevice } from './fightDevices.ts';
import { type LeaveAction, reduceLeaving } from './fightLeaving.ts';
import { move, turn } from './fightMoves.ts';
import { type MonsterGroup, rollInitiative, start } from './fightOpening.ts';
import { readMark, takeExit, useSecret, withArrivalSpotting } from './fightPlaces.ts';
import { isFace, withFight, withFighter } from './fightState.ts';
import { undoStep, withoutTrail, withoutTrails } from './fightSteps.ts';
import { endTurn } from './fightTurns.ts';
import type { GameState, Piece } from './gameState.ts';
import { newPieceFor } from './pieces.ts';
import { spoilsAfter } from './spoils.ts';
import { disarmTrap, withHeldGates } from './traps.ts';

export type FightAction =
  | {
      readonly type: 'startFight';
      readonly map: string;
      readonly characters: readonly string[];
      readonly monsters: readonly MonsterGroup[];
      readonly exploring?: boolean;
    }
  | { readonly type: 'beginCombat' }
  | {
      readonly type: 'rollInitiative';
      readonly faces: Readonly<Record<string, number>>;
      readonly at: number;
      readonly reason: string;
    }
  | {
      readonly type: 'moveFighter';
      readonly fighter: string;
      readonly to: Tile;
      readonly free: boolean;
    }
  | {
      readonly type: 'attack';
      readonly fighter: string;
      readonly choice: AttackChoice;
      readonly target: Tile;
      readonly face: number;
      readonly at: number;
      readonly reason: string;
    }
  | { readonly type: 'undoStep'; readonly fighter: string }
  | { readonly type: 'turnFighter'; readonly fighter: string; readonly facing: Facing }
  | {
      readonly type: 'announceAttack';
      readonly fighter: string;
      readonly skillName: string;
      readonly target: Tile;
    }
  | { readonly type: 'useSecret'; readonly fighter: string; readonly tile: Tile }
  | { readonly type: 'disarmTrap'; readonly fighter: string; readonly tile: Tile }
  | { readonly type: 'useDevice'; readonly fighter: string; readonly device: string }
  | LeaveAction
  | { readonly type: 'readMark'; readonly fighter: string; readonly tile: Tile }
  | {
      readonly type: 'takeExit';
      readonly fighter: string;
      readonly tile: Tile;
      readonly anchor?: string;
    }
  | { readonly type: 'revealFoe'; readonly fighter: string }
  | { readonly type: 'endTurn'; readonly spots?: Readonly<Record<string, number>> }
  | {
      readonly type: 'endFight';
      readonly pieces: readonly NewPiece[];
      readonly rolls: readonly Roll[];
    }
  | {
      readonly type: 'endEncounter';
      readonly pieces: readonly NewPiece[];
      readonly rolls: readonly Roll[];
    };

function withoutAnnouncement(state: GameState): GameState {
  if (!state.fight?.announced) {
    return state;
  }
  const { announced: _, ...fight } = state.fight;
  return { ...state, fight };
}

function endTurnUnannounced(...args: Parameters<typeof endTurn>): GameState {
  return withoutAnnouncement(endTurn(...args));
}

function reduceFightAction(state: GameState, action: FightAction): GameState {
  if (action.type === 'startFight') {
    return withArrivalSpotting(
      start(state, action.map, action.characters, action.monsters, action.exploring === true),
    );
  }
  const fight = state.fight;
  if (!fight) {
    return state;
  }
  switch (action.type) {
    case 'rollInitiative':
      return rollInitiative(state, fight, action.faces, action.at, action.reason);
    case 'moveFighter':
      return move(state, fight, action.fighter, action.to, action.free);
    case 'undoStep':
      return undoStep(state, fight, action.fighter);
    case 'attack':
      return withoutAnnouncement(attack(state, fight, action));
    case 'announceAttack':
      return currentFighter(fight)?.id === action.fighter
        ? withFight(state, {
            ...fight,
            announced: {
              fighter: action.fighter,
              skillName: action.skillName,
              target: action.target,
            },
          })
        : state;
    case 'turnFighter':
      return turn(state, fight, action.fighter, action.facing);
    case 'useSecret':
      return useSecret(state, fight, action.fighter, action.tile);
    case 'disarmTrap':
      return disarmTrap(state, fight, action.fighter, action.tile);
    case 'useDevice':
      return useDevice(state, fight, action.fighter, action.device);
    case 'leaveChoice':
      return reduceLeaving(state, action);
    case 'readMark':
      return readMark(state, fight, action.fighter, action.tile);
    case 'takeExit':
      return takeExit(state, fight, action.fighter, action.tile, action.anchor);
    case 'revealFoe':
      return withFight(state, withShown(fight, new Set([action.fighter])));
    case 'beginCombat': {
      if (!fight.exploring) {
        return state;
      }
      const fighters = withEncounter(state, fight);
      const anyFoe = fighters.some(
        (fighter) =>
          fighter.side === 'foes' &&
          !isResting(fighter) &&
          !isHidden(fighter) &&
          !isDown(state, fighter),
      );
      const foesAround = fight.fighters.some(
        (fighter) => fighter.side === 'foes' && !isHidden(fighter) && !isDown(state, fighter),
      );
      return anyFoe || !foesAround
        ? withFight(state, {
            ...fight,
            exploring: false,
            encounter: true,
            firstRound: fight.round,
            order: [],
            turn: WAITING_FOR_INITIATIVE,
            fighters: fighters.map((fighter) => ({ ...fighter, moved: 0, acted: false })),
          })
        : state;
    }
    case 'endTurn':
      return endTurnUnannounced(
        state,
        fight,
        Object.fromEntries(Object.entries(action.spots ?? {}).filter(([, face]) => isFace(face))),
      );
    case 'endEncounter': {
      if (fight.practice !== undefined) {
        return fightResult(state, fight) === 'won' ? closeChallenge(state, fight) : state;
      }
      const made = action.pieces.map((piece) => newPieceFor(state, piece));
      if (
        made.includes(null) ||
        !action.rolls.every(rollFits) ||
        fightResult(state, fight) !== 'won'
      ) {
        return state;
      }
      const beaten = withBeaten(state, fight.defeated);
      const { encounter: _, ...rest } = fight;
      return {
        ...withoutFightUses(
          withFallenStanding(
            withMealsEaten(foesLeft(state, fight) ? beaten : withMapWon(beaten, fight.map)),
            partyCharacters(fight),
          ),
        ),
        fight: {
          ...rest,
          exploring: true,
          order: [],
          turn: WAITING_FOR_INITIATIVE,
          defeated: [],
          surprise: [],
          fighters: fight.fighters.map((fighter) => {
            const { thrown: _, ...held } = isResting(fighter) ? awake(fighter) : fighter;
            return { ...held, moved: 0, acted: false };
          }),
        },
        spoils: spoilsAfter(
          state,
          made.filter((piece): piece is Piece => piece !== null),
        ),
        rolls: action.rolls.reduce<Roll[]>((all, roll) => withRoll(all, roll), [...state.rolls]),
      };
    }
    case 'endFight': {
      if (fight.practice !== undefined) {
        return closeChallenge(state, fight);
      }
      const made = action.pieces.map((piece) => newPieceFor(state, piece));
      if (made.includes(null) || !action.rolls.every(rollFits)) {
        return state;
      }
      const foes = fight.fighters.filter((each) => each.side !== 'party');
      const won = !fight.exploring && foes.length > 0 && foes.every((each) => isDown(state, each));
      const closed = fight.exploring
        ? state
        : withMealsEaten(
            won ? withBeaten(withMapWon(state, fight.map), foes.flatMap(templatesOf)) : state,
          );
      const lost =
        fight.fighters.some((each) => each.side === 'party') &&
        fightResult(state, fight) === 'lost';
      const kept = lost ? [] : made.filter((piece): piece is Piece => piece !== null);
      return {
        ...withoutFightUses(lost ? closed : withFallenStanding(closed, partyCharacters(fight))),
        fight: null,
        spoils: spoilsAfter(state, kept),
        rolls: action.rolls.reduce<Roll[]>((all, roll) => withRoll(all, roll), [...state.rolls]),
      };
    }
  }
}

const SIGHT_ACTIONS: ReadonlySet<FightAction['type']> = new Set([
  'startFight',
  'takeExit',
  'useSecret',
  'disarmTrap',
  'beginCombat',
  'endEncounter',
]);

function withPartySight(before: GameState, after: GameState, action: FightAction): GameState {
  const fight = after.fight;
  const map = fight && after.maps[fight.map];
  if (!fight || !map || after === before || !isFoggy(map)) {
    return after;
  }
  const walking = action.type === 'moveFighter';
  if (!walking && !SIGHT_ACTIONS.has(action.type)) {
    return after;
  }
  const was = new Map(before.fight?.fighters.map((fighter) => [fighter.id, fighter.tile]));
  const walked = (fighter: Fighter) => {
    const tile = was.get(fighter.id);
    return tile === undefined || tile.x !== fighter.tile.x || tile.y !== fighter.tile.y;
  };
  const eyes = fight.fighters
    .filter(
      (fighter) =>
        fighter.side === 'party' && !isDown(after, fighter) && (!walking || walked(fighter)),
    )
    .flatMap(fighterTiles);
  if (eyes.length === 0) {
    return after;
  }
  const explored = withExplored(map, sightFrom(mapSeenBy(map, PARTY), eyes));
  return explored === map ? after : { ...after, maps: { ...after.maps, [map.id]: explored } };
}

const STEP_CLOSERS: ReadonlySet<FightAction['type']> = new Set([
  'attack',
  'readMark',
  'revealFoe',
  'useDevice',
  'useSecret',
  'disarmTrap',
  'takeExit',
  'endTurn',
  'beginCombat',
  'rollInitiative',
]);

function withStepsClosed(before: GameState, after: GameState, action: FightAction): GameState {
  const fight = after.fight;
  return fight && after !== before && STEP_CLOSERS.has(action.type)
    ? withFight(after, withoutTrails(fight))
    : after;
}

function withRevealingStepKept(
  before: GameState,
  after: GameState,
  action: FightAction,
): GameState {
  const fight = after.fight;
  if (action.type !== 'moveFighter' || action.free || !fight || after === before) {
    return after;
  }
  if (before.maps[fight.map] === after.maps[fight.map]) {
    return after;
  }
  const walker = fight.fighters.find((each) => each.id === action.fighter);
  return walker?.trail === undefined
    ? after
    : withFight(after, withFighter(fight, withoutTrail(walker)));
}

export function reduceFight(state: GameState, action: FightAction): GameState {
  const after = reduceFightAction(state, action);
  const seen = withPartySight(
    state,
    withStepsClosed(state, after === state ? after : withHeldGates(after), action),
    action,
  );
  return withGroundSettled(state, withRevealingStepKept(state, seen, action));
}

function withGroundSettled(before: GameState, after: GameState): GameState {
  const was = before.fight;
  const map = was ? after.maps[was.map] : undefined;
  const over = !after.fight || (after.fight.exploring && !was?.exploring);
  if (!was || !map?.scorched || !over) {
    return after;
  }
  return { ...after, maps: { ...after.maps, [map.id]: withoutGround(map) } };
}
