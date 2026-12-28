import type Phaser from 'phaser';
import { type BattleMap, type Secret, type Tile, terrainAt } from '../../core/map/battleMap.ts';

const INK = 0x14161f;
const STONE = 0x9a9488;
const STONE_EDGE = 0x5d584f;
const WIRE = 0xd9cfb4;
const PEG = 0x6b4a2b;
const SPENT = 0x5b6070;

function runsAcross(map: BattleMap, trap: Secret): boolean {
  const wall = (dx: number, dy: number) =>
    terrainAt(map, { x: trap.tile.x + dx, y: trap.tile.y + dy }) === 'wall';
  if (wall(-1, 0) && wall(1, 0)) {
    return true;
  }
  if (wall(0, -1) && wall(0, 1)) {
    return false;
  }
  return map.secrets.some(
    (other) =>
      other.kind === 'trap' &&
      other.trap === 'wire' &&
      other.tile.y === trap.tile.y &&
      Math.abs(other.tile.x - trap.tile.x) === 1,
  );
}

export function paintTrap(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  trap: Secret,
  x: number,
  y: number,
  size: number,
  spent: boolean,
): boolean {
  const line = Math.max(1, size * 0.05);
  if (trap.trap === 'wire') {
    const across = runsAcross(map, trap);
    const half = size * 0.5;
    graphics.lineStyle(Math.max(1, size * 0.035), spent ? SPENT : WIRE, 1);
    if (spent) {
      graphics.lineBetween(x - half, y, x - size * 0.12, y + size * 0.14);
      graphics.lineBetween(x + half, y, x + size * 0.1, y - size * 0.12);
    } else if (across) {
      graphics.lineBetween(x - half, y, x + half, y);
    } else {
      graphics.lineBetween(x, y - half, x, y + half);
    }
    graphics.fillStyle(PEG, 1);
    graphics.fillCircle(across ? x - half * 0.86 : x, across ? y : y - half * 0.86, size * 0.05);
    return true;
  }
  if (trap.trap === 'plate') {
    const side = size * 0.62;
    graphics.fillStyle(spent ? SPENT : STONE, 1);
    graphics.lineStyle(line, spent ? INK : STONE_EDGE, 1);
    graphics.fillRect(x - side / 2, y - side / 2, side, side);
    graphics.strokeRect(x - side / 2, y - side / 2, side, side);
    graphics.lineStyle(line, INK, 0.5);
    graphics.strokeRect(x - side / 3, y - side / 3, (side * 2) / 3, (side * 2) / 3);
    return true;
  }
  return false;
}

const THREAD = 0xe8dcb8;

export function paintThread(
  graphics: Phaser.GameObjects.Graphics,
  route: readonly Tile[],
  left: number,
  top: number,
  size: number,
): void {
  graphics.lineStyle(Math.max(1, size * 0.03), THREAD, 0.85);
  for (let index = 1; index < route.length; index += 1) {
    const from = route[index - 1];
    const to = route[index];
    if (!from || !to) {
      continue;
    }
    const sway = index % 2 === 0 ? 0.08 : -0.08;
    graphics.lineBetween(
      left + (from.x + 0.5 + sway) * size,
      top + (from.y + 0.5 - sway) * size,
      left + (to.x + 0.5 - sway) * size,
      top + (to.y + 0.5 + sway) * size,
    );
  }
}

const BARS = 0x3b3f4a;
const BARS_EDGE = 0x8b909c;

export function paintGate(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  size: number,
  open: boolean,
): void {
  const half = size * 0.46;
  const drop = open ? size * 0.22 : half * 2;
  graphics.fillStyle(0x000000, open ? 0 : 0.25);
  graphics.fillRect(x - half, y - half, half * 2, half * 2);
  graphics.lineStyle(Math.max(2, size * 0.07), BARS, 1);
  for (const dx of [-0.3, -0.1, 0.1, 0.3]) {
    graphics.lineBetween(x + dx * size, y - half, x + dx * size, y - half + drop);
  }
  graphics.lineStyle(Math.max(2, size * 0.06), BARS_EDGE, 1);
  graphics.lineBetween(x - half, y - half + drop * 0.35, x + half, y - half + drop * 0.35);
  if (!open) {
    graphics.lineBetween(x - half, y + half * 0.4, x + half, y + half * 0.4);
  }
}
