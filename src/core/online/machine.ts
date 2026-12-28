import { waitingCharacters } from '../character/creation.ts';
import { decisionsDue } from '../decisions/decisions.ts';
import { type Roll, rollCheck } from '../dice/dice.ts';
import { resolveSkill } from '../fight/attack.ts';
import { weaponryOf } from '../fight/attackChoices.ts';
import { planTurn } from '../fight/bot.ts';
import {
  beingOfFighter,
  currentFighter,
  type Fight,
  fighterSize,
  fightResult,
  foesSeeParty,
  isDown,
  isHidden,
  WAITING_FOR_INITIATIVE,
} from '../fight/fight.ts';
import { partySees } from '../fight/partySight.ts';
import { DIE_SIDES, drawLoot, rollDie } from '../loot/loot.ts';
import { stepsBetween, WALK_STEP_MILLISECONDS } from '../map/pathing.ts';
import type { Action, NewPiece } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import { reduce } from '../state/reduce.ts';
import { roams } from '../state/roam.ts';

export interface MachineWords {
  readonly initiative: string;
  readonly loot: string;
  readonly bareHands: string;
  attack(attack: string, targets: string): string;
}

interface RolledLoot {
  readonly rolled: readonly {
    readonly template: string;
    readonly face: number;
    readonly pieces: readonly NewPiece[];
  }[];
  readonly drop: readonly NewPiece[];
  readonly rolls: readonly Roll[];
}

export function rollFightLoot(
  state: GameState,
  random: () => number,
  at: number,
  reason: string,
): RolledLoot {
  const defeated = state.fight?.practice === undefined ? (state.fight?.defeated ?? []) : [];
  const rolled = defeated.map((template) => {
    const monster = state.monsters[template];
    const face = rollDie(random);
    return { template, face, pieces: monster ? drawLoot(state, monster.loot, face, random) : [] };
  });
  return {
    rolled,
    drop: rolled.flatMap(({ pieces }) => pieces),
    rolls: rolled.map(({ template, face }) => ({
      who: state.monsters[template]?.name ?? '',
      at,
      reason,
      spec: { count: 1, sides: DIE_SIDES, modifier: 0 },
      faces: [face],
      plain: true as const,
    })),
  };
}

export function closingType(state: GameState): 'endFight' | 'endEncounter' {
  return state.fight && fightResult(state, state.fight) === 'won' ? 'endEncounter' : 'endFight';
}

export function turnSpots(state: GameState, random: () => number): Record<string, number> {
  const map = state.fight && state.maps[state.fight.map];
  const hidden = (state.fight?.fighters ?? []).filter(isHidden);
  return Object.fromEntries(
    [
      ...(map?.secrets ?? []),
      ...(map?.exits ?? []).filter((exit) => exit.hidden !== undefined),
      ...hidden,
    ].map((each) => [each.id, rollCheck(random)]),
  );
}

export function initiativeFaces(
  state: GameState,
  fight: Fight,
  random: () => number,
): Record<string, number> {
  return Object.fromEntries(
    fight.fighters
      .filter((fighter) => !isDown(state, fighter))
      .map((fighter) => [fighter.id, rollCheck(random)]),
  );
}

function foeTurn(state: GameState, random: () => number, at: number, words: MachineWords) {
  const fight = state.fight;
  const map = fight && state.maps[fight.map];
  const current = fight && currentFighter(fight);
  if (!fight || !map || !current) {
    return [];
  }
  const plan = planTurn(state, fight, map);
  const actions: Action[] = [];
  let now = state;
  const take = (action: Action) => {
    actions.push(action);
    now = reduce(now, action);
  };
  const move = () => {
    if (plan.move) {
      take({ type: 'moveFighter', fighter: current.id, to: plan.move, free: false });
    }
  };
  if (!plan.actsFirst) {
    move();
  }
  const being = beingOfFighter(now, current);
  const weaponry = plan.attack && being && weaponryOf(now, being, plan.attack.choice);
  const user = now.fight?.fighters.find((each) => each.id === current.id);
  if (plan.attack && weaponry && user && now.fight) {
    take({
      type: 'announceAttack',
      fighter: current.id,
      skillName: weaponry.name || words.bareHands,
      target: plan.attack.target,
    });
    const face = rollCheck(random);
    const outcome = now.fight
      ? resolveSkill(now, now.fight, map, user, plan.attack.target, weaponry, face)
      : null;
    take({
      type: 'attack',
      fighter: current.id,
      choice: plan.attack.choice,
      target: plan.attack.target,
      face,
      at,
      reason: words.attack(
        weaponry.name || words.bareHands,
        (outcome?.targets ?? []).map((each) => each.name).join(', '),
      ),
    });
  }
  if (plan.actsFirst) {
    move();
  }
  if (plan.facing) {
    take({ type: 'turnFighter', fighter: current.id, facing: plan.facing });
  }
  take({ type: 'endTurn', spots: turnSpots(now, random) });
  return actions;
}

function seenMove(before: GameState, after: GameState, fighter: string): boolean {
  const was = before.fight?.fighters.find((each) => each.id === fighter);
  const now = after.fight?.fighters.find((each) => each.id === fighter);
  return (
    (before.fight !== null && was !== undefined && partySees(before, before.fight, was)) ||
    (after.fight !== null && now !== undefined && partySees(after, after.fight, now))
  );
}

export function machineSteps(actions: Action[], state?: GameState): Action[][] {
  const steps: Action[][] = [[]];
  let now = state;
  for (const action of actions) {
    steps.at(-1)?.push(action);
    const before = now;
    now = now && reduce(now, action);
    const shown =
      before === undefined ||
      now === undefined ||
      action.type !== 'moveFighter' ||
      seenMove(before, now, action.fighter);
    if ((action.type === 'moveFighter' && shown) || action.type === 'announceAttack') {
      steps.push([]);
    }
  }
  return steps.filter((step) => step.length > 0);
}

export const ANNOUNCE_MILLISECONDS = 700;

export function walkMilliseconds(state: GameState, step: readonly Action[]): number {
  let now = state;
  let total = 0;
  for (const action of step) {
    const fight = now.fight;
    const map = fight && now.maps[fight.map];
    const mover =
      action.type === 'moveFighter'
        ? fight?.fighters.find((each) => each.id === action.fighter)
        : undefined;
    if (action.type === 'moveFighter' && map && mover) {
      total +=
        stepsBetween(map, mover.tile, action.to, fighterSize(mover)).length *
        WALK_STEP_MILLISECONDS;
    }
    if (action.type === 'announceAttack') {
      total += ANNOUNCE_MILLISECONDS;
    }
    now = reduce(now, action);
  }
  return total;
}

export type MasterDue =
  | { readonly kind: 'admit' }
  | { readonly kind: 'decision'; readonly decision: string }
  | { readonly kind: 'beginCombat' }
  | { readonly kind: 'close' }
  | { readonly kind: 'initiative' }
  | { readonly kind: 'foeTurn' };

export function masterDue(state: GameState, simulating = false): MasterDue | null {
  if (state.playMode !== 'videogame' && !simulating) {
    return null;
  }
  if (!simulating && waitingCharacters(state).length > 0) {
    return { kind: 'admit' };
  }
  const due = simulating ? undefined : decisionsDue(state)[0];
  if (due) {
    return { kind: 'decision', decision: due.id };
  }
  const fight = state.fight;
  if (!fight) {
    return null;
  }
  if (fight.exploring && foesSeeParty(state, fight)) {
    return { kind: 'beginCombat' };
  }
  if (fight.exploring && (roams(state, fight) || fight.turn !== WAITING_FOR_INITIATIVE)) {
    return null;
  }
  if (fightResult(state, fight) !== null) {
    return { kind: 'close' };
  }
  if (fight.turn === WAITING_FOR_INITIATIVE) {
    return { kind: 'initiative' };
  }
  return currentFighter(fight)?.side === 'foes' ? { kind: 'foeTurn' } : null;
}

export function machineActions(
  state: GameState,
  random: () => number,
  at: number,
  words: MachineWords,
  simulating = false,
): Action[] {
  const due = masterDue(state, simulating);
  const fight = state.fight;
  if (simulating && due?.kind === 'close') {
    return [];
  }
  switch (due?.kind) {
    case 'admit':
      return [{ type: 'admitEveryone' }];
    case 'decision':
      return [{ type: 'openDecision', decision: due.decision }];
    case 'beginCombat':
      return [{ type: 'beginCombat' }];
    case 'close': {
      const { drop, rolls } = rollFightLoot(state, random, at, words.loot);
      return [{ type: closingType(state), pieces: drop, rolls }];
    }
    case 'initiative':
      return fight
        ? [
            {
              type: 'rollInitiative',
              faces: initiativeFaces(state, fight, random),
              at,
              reason: words.initiative,
            },
          ]
        : [];
    case 'foeTurn':
      return foeTurn(state, random, at, words);
    default:
      return [];
  }
}
