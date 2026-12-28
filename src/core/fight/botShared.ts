import type { Stride } from '../gems/gems.ts';
import { type BattleMap, keyTile, type Tile } from '../map/battleMap.ts';
import { distance } from '../map/pathing.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { readyWeaponry } from './armed.ts';
import { type AttackChoice, attackChoicesOf, type Weaponry, weaponryOf } from './attackChoices.ts';
import { FAR_REACH } from './behaviours.ts';
import { beingOfFighter, type Facing, type Fight, type Fighter, fighterSize } from './fight.ts';

export const REACH_SLACK = 1.5;

interface PlannedAttack {
  readonly choice: AttackChoice;
  readonly target: Tile;
}

export interface PlannedTurn {
  readonly move: Tile | null;
  readonly attack: PlannedAttack | null;
  readonly actsFirst: boolean;
  readonly facing: Facing | null;
  readonly device?: string;
  readonly disarm?: Tile;
}

export type Plan = Omit<PlannedTurn, 'facing'> & { readonly facing?: Facing };

export const IDLE: PlannedTurn = { move: null, attack: null, actsFirst: false, facing: null };

export interface Ready {
  readonly choice: AttackChoice;
  readonly weaponry: Weaponry;
}

export interface Candidate {
  readonly tile: Tile;
  readonly cost: number;
  readonly attack: PlannedAttack;
  readonly score: number;
}

export function readyChoices(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  being: Character,
): Ready[] {
  return attackChoicesOf(state, being).flatMap((choice) => {
    const weaponry = readyWeaponry(state, fight, fighter, being, choice);
    return weaponry ? [{ choice, weaponry }] : [];
  });
}

export function reachOf(weaponry: Weaponry): number {
  const { area, size, effect, distance: run } = weaponry.skill;
  if (effect === 'charge') {
    return run + 1;
  }
  if (area === 'around' || area === 'line') {
    return size;
  }
  return weaponry.range + (area === 'blast' ? size : 0);
}

export function tilesOf(reach: ReadonlyMap<string, number>): { tile: Tile; cost: number }[] {
  return [...reach].map(([key, cost]) => ({ tile: keyTile(key), cost }));
}

function axisGap(from: number, ownSize: number, to: number, theirSize: number): number {
  return Math.max(0, to - (from + ownSize - 1), from - (to + theirSize - 1));
}

const ORIGIN = { x: 0, y: 0 };

export function gapTo(tile: Tile, foes: readonly Fighter[], size = 1): number {
  let best = Number.POSITIVE_INFINITY;
  for (const foe of foes) {
    const theirs = fighterSize(foe);
    const gap = distance(ORIGIN, {
      x: axisGap(tile.x, size, foe.tile.x, theirs),
      y: axisGap(tile.y, size, foe.tile.y, theirs),
    });
    if (gap < best) {
      best = gap;
    }
  }
  return best;
}

export type Danger = (tile: Tile) => number;

export interface Walking {
  readonly seen: BattleMap;
  readonly avoided: ReadonlySet<string>;
  readonly stride: Stride;
  readonly size: number;
  readonly gapOf: GapOf;
}

export const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export const SAFE: Danger = () => 0;

export type GapOf = (tile: Tile) => number;

export function isBackline(state: GameState, fighter: Fighter): boolean {
  const being = beingOfFighter(state, fighter);
  const choices = being ? attackChoicesOf(state, being) : [];
  const held = choices.flatMap((choice) => (choice.kind === 'weapon' ? [choice.weapon] : []));
  const main = Math.min(...held);
  const weapons = being
    ? choices
        .filter((choice) => choice.kind !== 'weapon' || choice.weapon === main)
        .flatMap((choice) => weaponryOf(state, being, choice) ?? [])
    : [];
  return (
    weapons.length > 0 &&
    (weapons.some((weaponry) => weaponry.skill.effect === 'heal') ||
      weapons.every((weaponry) => weaponry.range >= FAR_REACH))
  );
}
