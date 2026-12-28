import type { BattleMap } from '../map/battleMap.ts';
import { isFoggy, sightFrom } from '../map/fog.ts';
import { mapSeenBy, PARTY } from '../map/secrets.ts';
import type { GameState } from '../state/gameState.ts';
import { type Fight, type Fighter, fighterTiles, isDown } from './fight.ts';

const kept = new WeakMap<Fight, ReadonlySet<number>>();
const keptByEyes = new WeakMap<BattleMap, Map<string, ReadonlySet<number>>>();

export function partySight(state: GameState, fight: Fight): ReadonlySet<number> {
  const known = kept.get(fight);
  if (known) {
    return known;
  }
  const map = state.maps[fight.map];
  if (!map) {
    return new Set();
  }
  const eyes = fight.fighters
    .filter((fighter) => fighter.side === 'party' && !isDown(state, fighter))
    .flatMap(fighterTiles);
  const byEyes = keptByEyes.get(map) ?? new Map<string, ReadonlySet<number>>();
  keptByEyes.set(map, byEyes);
  const key = eyes.map((eye) => `${eye.x},${eye.y}`).join(' ');
  const seen = byEyes.get(key) ?? sightFrom(mapSeenBy(map, PARTY), eyes);
  byEyes.set(key, seen);
  kept.set(fight, seen);
  return seen;
}

export function partySees(state: GameState, fight: Fight, fighter: Fighter): boolean {
  const map = state.maps[fight.map];
  const seen = partySight(state, fight);
  return (
    fighter.side === 'party' ||
    map === undefined ||
    !isFoggy(map) ||
    (map !== undefined &&
      fighterTiles(fighter).some((tile) => seen.has(tile.y * map.width + tile.x)))
  );
}
