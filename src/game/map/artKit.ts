import type Phaser from 'phaser';
import type { MapStyle } from '../../core/map/battleMap.ts';
import type { PropKind } from '../../core/map/props.ts';

export const ART_PIXELS_PER_SQUARE = 128;
export const ART_FOLDER = 'art/2mt';

export const ART_PIECES = {
  floorStone: 6,
  floorBoards: 6,
  floorDungeon: 6,
  floorClassic: 8,
  door: 1,
  doorOpen: 1,
  pillar: 1.05,
  table: 1.3,
  shelf: 1,
  flowers: 0.7,
  banner: 0.9,
  rug: 2,
  crate: 0.8,
  barrel: 0.75,
  statue: 1,
  anvil: 0.8,
  campfire: 1.3,
  bones: 0.5,
  lantern: 0.55,
  altar: 2,
  bench: 1.6,
  candles: 0.6,
  brazier: 0.9,
  window: 1,
  cart: 0.62,
  bush: 1,
  floorDirt: 8,
  roof: 6,
  roofThatch: 6,
  stall: 1.7,
  stallFish: 1.7,
  stallCloth: 1.7,
  tree: 1.9,
  well: 1.3,
  water: 8,
  lilies: 1,
  floorRock: 6,
  stainA: 2,
  stainB: 2,
  rubbleSmall: 1.05,
  rubbleMedium: 1.3,
  pebbles: 0.62,
  floorGrass: 8,
  floorForest: 10,
  floorSwamp: 10,
  boulder: 1.25,
  boulderTwo: 1.15,
  treeTwo: 1.9,
  treeThree: 1.9,
  fern: 0.85,
  foliage: 1.05,
  bridge: 7,
  stonePillar: 0.8,
  current: 1.2,
  currentTwo: 0.8,
  currentThree: 1.2,
  foam: 2,
  sunkenRocks: 1.1,
  floorSand: 10,
  floorSnow: 10,
  floorStraw: 10,
  floorLeaves: 10,
  floorFlags: 6,
  stone: 1.3,
  stoneTwo: 1.2,
  shrub: 1.2,
  cactus: 0.9,
  desertGrass: 1.1,
  chest: 0.85,
  chestOpen: 0.85,
  trapdoor: 0.9,
} as const;
export type ArtPiece = keyof typeof ART_PIECES;

export const ART_PIECE_KEYS = Object.keys(ART_PIECES) as readonly ArtPiece[];

export function artTextureKey(piece: ArtPiece): string {
  return `art_${piece}`;
}

export function artUrl(piece: ArtPiece): string {
  return `${ART_FOLDER}/${piece}.webp`;
}

type WallArt = 'built' | 'rock' | 'boulders' | 'stones' | 'trees';

interface ArtFloor {
  readonly piece: ArtPiece;
  readonly tint: number;
  readonly walls: WallArt;
  readonly path: ArtPiece;
  readonly outdoors: boolean;
}

const PLAIN = 0xffffff;

export const ART_FLOORS: Partial<Readonly<Record<MapStyle, ArtFloor>>> = {
  castle: {
    piece: 'floorDungeon',
    tint: PLAIN,
    walls: 'built',
    path: 'floorStone',
    outdoors: false,
  },
  dungeon: {
    piece: 'floorClassic',
    tint: 0xc8ccd4,
    walls: 'built',
    path: 'floorStone',
    outdoors: false,
  },
  cave: { piece: 'floorRock', tint: 0xc4b6a0, walls: 'rock', path: 'floorStone', outdoors: false },
  mine: { piece: 'floorDirt', tint: 0xb89a78, walls: 'rock', path: 'floorStone', outdoors: false },
  town: { piece: 'floorDirt', tint: PLAIN, walls: 'built', path: 'floorStone', outdoors: true },
  plains: {
    piece: 'floorGrass',
    tint: PLAIN,
    walls: 'boulders',
    path: 'floorDirt',
    outdoors: true,
  },
  forest: {
    piece: 'floorForest',
    tint: 0xd8e4c8,
    walls: 'trees',
    path: 'floorDirt',
    outdoors: true,
  },
  swamp: { piece: 'floorSwamp', tint: 0xb8b890, walls: 'trees', path: 'floorDirt', outdoors: true },
  rocks: {
    piece: 'floorDirt',
    tint: 0xc8c0b0,
    walls: 'stones',
    path: 'floorStone',
    outdoors: true,
  },
  desert: { piece: 'floorSand', tint: PLAIN, walls: 'stones', path: 'floorDirt', outdoors: true },
  snow: { piece: 'floorSnow', tint: PLAIN, walls: 'stones', path: 'floorDirt', outdoors: true },
};

export const ROOF_PIECE: ArtPiece = 'roof';
export const THATCH_PIECE: ArtPiece = 'roofThatch';
export const THATCHED: readonly MapStyle[] = [
  'plains',
  'forest',
  'swamp',
  'snow',
  'desert',
  'rocks',
];
export const ROOF_TINTS: readonly number[] = [0xf2b48c, 0xe0846a, 0xd8c79a, 0xf59c6c, 0xcfa58e];
export const STALL_PIECES: readonly ArtPiece[] = ['stall', 'stallFish', 'stallCloth'];
export const BOULDER_PIECES: readonly ArtPiece[] = ['boulder', 'boulderTwo'];
export const TREE_PIECES: readonly ArtPiece[] = ['tree', 'treeTwo', 'treeThree'];
export const STONE_PIECES: readonly ArtPiece[] = ['stone', 'stoneTwo'];
export const STONE_TINTS: Partial<Readonly<Record<MapStyle, number>>> = {
  desert: 0xe8c8a0,
  snow: 0xf2f6ff,
};
export const OUTDOOR_PROP_ART: Partial<Readonly<Record<PropKind, ArtPiece>>> = {
  pillar: 'stonePillar',
};

export const PROP_ART: Partial<Readonly<Record<PropKind, ArtPiece>>> = {
  table: 'table',
  shelf: 'shelf',
  flowers: 'flowers',
  banner: 'banner',
  crate: 'crate',
  barrel: 'barrel',
  statue: 'statue',
  anvil: 'anvil',
  campfire: 'campfire',
  bones: 'bones',
  pillar: 'pillar',
  altar: 'altar',
  bench: 'bench',
  brazier: 'brazier',
  candles: 'candles',
  window: 'window',
  cart: 'cart',
  bush: 'bush',
  stall: 'stall',
  tree: 'tree',
  well: 'well',
};

export function hasArt(style: MapStyle): boolean {
  return ART_FLOORS[style] !== undefined;
}

export function tileFrame(scene: Phaser.Scene, piece: ArtPiece, x: number, y: number): string {
  const texture = scene.textures.get(artTextureKey(piece));
  const across =
    Math.floor(texture.source[0]?.width ?? ART_PIXELS_PER_SQUARE) / ART_PIXELS_PER_SQUARE;
  const column = x % Math.max(1, Math.floor(across));
  const row = y % Math.max(1, Math.floor(across));
  const name = `tile_${column}_${row}`;
  if (!texture.has(name)) {
    texture.add(
      name,
      0,
      column * ART_PIXELS_PER_SQUARE,
      row * ART_PIXELS_PER_SQUARE,
      ART_PIXELS_PER_SQUARE,
      ART_PIXELS_PER_SQUARE,
    );
  }
  return name;
}
