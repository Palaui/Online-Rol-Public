import { strideOf } from '../core/character/stats.ts';
import {
  type BattleMap,
  canStand,
  canWalk,
  footprint,
  type MapExit,
  type Tile,
  terrainAt,
  tileKey,
} from '../core/map/battleMap.ts';
import { decorOf } from '../core/map/decor.ts';
import { propAt } from '../core/map/props.ts';
import type { GameState } from '../core/state/gameState.ts';
import { decorEntry, decorSize } from './decorCatalogue.ts';

const PASSABLE_WORDS =
  /rug|carpet|mat\b|chair|stool|bench|cushion|door|curtain|window|stairs|trap ?door|light|lantern|candle|banner|bunting|ribbon|web|dust|dirt|stain|scuff|crack|track|crumb|spill|splatter|puddle|blood|path|road|grass|fern|foliage|flower|leaf|leaves|moss|soil|pebble|rubble|bones?\b|skull|plank|floor|edging|imperfection|shadow|post|pillar|column|cup|mug|plate|bread|food|scroll|paper|book|coin|gem|tankard|sack|bucket|firewood|shine|sparkle|lily|current|submerged|chandelier|trophy|mount|head|antler|tree|canopy|treetop|bush|hay/i;
const BLOCKING_AREA = 0.9;

interface MapProblem {
  readonly map: string;
  readonly what: string;
}

export function placementProblems(state: GameState, map: BattleMap): MapProblem[] {
  const problems: MapProblem[] = [];
  const taken = new Map<string, string>();
  const claim = (key: string, who: string) => {
    const before = taken.get(key);
    if (before) {
      problems.push({ map: map.id, what: `${who} shares ${key} with ${before}` });
    }
    taken.set(key, who);
  };
  for (const foe of map.foes) {
    const monster = state.monsters[foe.template];
    const who = `${foe.template} at ${tileKey(foe.tile)}`;
    if (!monster) {
      problems.push({ map: map.id, what: `${who} is unknown` });
      continue;
    }
    if (!canStand(map, foe.tile, monster.size, strideOf(state, monster))) {
      problems.push({ map: map.id, what: `${who} cannot stand there` });
    }
    for (const tile of footprint(foe.tile, monster.size)) {
      claim(tileKey(tile), who);
    }
  }
  for (const standing of [...map.people, ...map.vendors]) {
    const who = `${standing.name} at ${tileKey(standing.tile)}`;
    if (!canWalk(terrainAt(map, standing.tile))) {
      problems.push({ map: map.id, what: `${who} stands on ${terrainAt(map, standing.tile)}` });
    }
    claim(tileKey(standing.tile), who);
  }
  const beside = (tile: Tile) =>
    [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ].some((step) => canWalk(terrainAt(map, { x: tile.x + step.x, y: tile.y + step.y })));
  const roadInWall = (exit: MapExit) =>
    exit.to === null &&
    (exit.tile.x === 0 ||
      exit.tile.y === 0 ||
      exit.tile.x === map.width - 1 ||
      exit.tile.y === map.height - 1) &&
    beside(exit.tile);
  for (const exit of map.exits) {
    if (!canWalk(terrainAt(map, exit.tile)) && !roadInWall(exit)) {
      problems.push({ map: map.id, what: `exit at ${tileKey(exit.tile)} cannot be reached` });
    }
  }
  return problems;
}

export function unblockedFurniture(map: BattleMap): MapProblem[] {
  return decorOf(map).flatMap((piece) => {
    const entry = decorEntry(piece.piece);
    if (piece.home || piece.layer !== 'object' || !entry || PASSABLE_WORDS.test(entry.name)) {
      return [];
    }
    const { w, h } = decorSize(piece);
    if (w * h < BLOCKING_AREA) {
      return [];
    }
    const tile = { x: Math.floor(piece.centreX), y: Math.floor(piece.centreY) };
    const ground = terrainAt(map, tile);
    const standing = propAt(map, tile);
    return canWalk(ground) && !standing
      ? [{ map: map.id, what: `${entry.name} at ${tileKey(tile)} stands on open floor` }]
      : [];
  });
}
