import type Phaser from 'phaser';
import type { MapStyle, Tile } from '../../core/map/battleMap.ts';
import type { PropKind } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import type { Palette } from './mapPalettes.ts';

export type Graphics = Phaser.GameObjects.Graphics;

export interface PropSpot {
  readonly palette: Palette;
  readonly style: MapStyle;
  readonly tile: Tile;
  readonly px: number;
  readonly py: number;
  readonly size: number;
  readonly near: (dx: number, dy: number) => PropKind | undefined;
}

export const SHADOW = 0x000000;
export const WOOD = 0x8a5a32;
export const WOOD_DARK = 0x5a3b24;
export const WOOD_LIGHT = 0xb07a45;
export const IRON = 0x4a4f58;
export const STONE = 0xa8a8a0;
export const STONE_DARK = 0x6f6f68;
export const ROOF_CLAY = 0xa64b32;
export const ROOF_SLATE = 0x4f5868;
export const PLASTER = 0xdccba4;
export const LEAVES = 0x4f7d34;
export const LEAVES_LIGHT = 0x6f9f4a;
export const STRAW = 0xd9b45a;
export const FLAME = 0xffb347;
export const FLAME_CORE = 0xfff1a8;
export const RUG = 0x8f2e2e;
export const CLOTHS = [0xb83a3a, 0x3a6fb8, 0x3f8f4f, 0xc79a2e, 0x7a4fa0] as const;
export const GOODS = [0xe2554f, 0xf2c14e, 0x7fbf5a, 0xe9e2d0, 0x9b6bd1] as const;
export const SLATE_STYLES: readonly MapStyle[] = ['dungeon', 'mine', 'cave'];
export const BUILT_STYLES: readonly MapStyle[] = ['dungeon', 'castle'];

export function pick<T>(list: readonly T[], tile: Tile, salt: number): T {
  return list[Math.floor(hash(tile.x, tile.y, salt) * list.length) % list.length] as T;
}

export function shadow(graphics: Graphics, cx: number, cy: number, width: number, height: number) {
  graphics.fillStyle(SHADOW, 0.25);
  graphics.fillEllipse(cx, cy, width, height);
}
