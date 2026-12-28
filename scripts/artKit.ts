import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  ART_FOLDER,
  ART_PIECE_KEYS,
  ART_PIECES,
  ART_PIXELS_PER_SQUARE,
  type ArtPiece,
} from '../src/game/map/artKit.ts';

const SOURCE = process.env.ART_SOURCE ?? '.local/art-source';
const TARGET = join('public', ART_FOLDER);
const FURNITURE = 'Furniture-Map-Assets/Assets - 300 DPI (Print)';
const BUILDING = 'Medieval-Building-Map-Assets/Assets - 300 DPI (Print)';
const DUNGEON = 'Dungeon-Wall-Floor-Assets/Assets - 300 DPI (Print)/Neutral Stone';
const CASTLE = 'Castle-Furniture/Highres';
const CAVE = 'Cave-Room-Builder/300 DPI';
const ROOMS = 'Dungeon-Room-Builder/Assets - 300 DPI (Print)';
const CAMP = 'Bandit-Camp-Assets/Assets - 300 DPI (Print)';
const FOREST = 'Forest-Floor-Map-Assets/Assets - 300 DPI';
const ROADS = 'Grass-Road-Assets/Assets';
const HOUSES = 'Basic-Building-Assets/Assets, 300 DPI';
const MARKET = 'Marketplace-Map-Assets/Assets - 300 DPI (Print)';
const TREES = 'Forest-Treetop-Map-Assets/Assets - 300 DPI';
const STATUES = 'Statue-Map-Assets/Statue Map Assets/Assets - 300 DPI (Print)';
const RIVER = 'River-Water-Assets/Assets';
const GRIME = 'Grime-Shine-Assets/Grime & Shine Assets/Assets/Assets - 300 DPI (Print)';
const GROUND = 'Forest-Floor-Map-Assets/Textures - 300 DPI';
const SNOW = 'Snowy-Winter-Assets/Assets - 300 DPI';
const DESERT = 'Desert-Map-Assets';

const SOURCES: Readonly<Record<ArtPiece, string>> = {
  floorStone: `${BUILDING}/Textures/Texture - Stone Paving - 6x6.jpg`,
  floorBoards: `${BUILDING}/Textures/Texture - Floorboards A - 6x6.jpg`,
  floorDungeon: `${DUNGEON}/Texture - Floor A - 6x6.jpg`,
  floorClassic: `${ROOMS}/Texture - Classic Stone Floor (8x8).jpg`,
  door: `${DUNGEON}/Door - Square - Wood - Small - 1x1.png`,
  doorOpen: `${HOUSES}/Door - Narrow - 1x2.png`,
  pillar: `${DUNGEON}/Pillar - Round - 2x2.png`,
  table: `${FURNITURE}/Table - Rectangle 1 - Dark.png`,
  shelf: `${FURNITURE}/Storage - Bookshelf 1.a - Dark.png`,
  flowers: `${FURNITURE}/Clutter - Flowers 1.a.png`,
  banner: `${CASTLE}/Decoration, banner, 1.png`,
  rug: `${CASTLE}/Decoration, rug, carpet, long.png`,
  crate: `${FURNITURE}/Storage - Crate 1 - Dark.png`,
  barrel: `${FURNITURE}/Storage - Barrel 1 - Dark.png`,
  statue: `${FURNITURE}/Feature - Statue 1 - Stone.png`,
  anvil: `${FURNITURE}/Clutter - Anvil 1.png`,
  campfire: `${BUILDING}/Fire Pit - Lit - 3x3.png`,
  bones: `${FURNITURE}/Clutter - Skull - Human.png`,
  lantern: `${BUILDING}/Lantern A - Lit - 1x1.png`,
  altar: `${CASTLE}/Table, long, table cloth.png`,
  bench: `${FURNITURE}/Chair - Bench 1 - Dark.png`,
  candles: `${FURNITURE}/Light - Candle cluster - Lit.png`,
  brazier: `${FURNITURE}/Light - Brazier 1.a.png`,
  window: `${BUILDING}/Window A1 - 1x1.png`,
  cart: `${CAMP}/Small Bandit Cart.webp`,
  bush: `${FOREST}/Bush 2 - Green 1.png`,
  floorDirt: `${ROADS}/8x8 dirt texture.jpg`,
  roof: `${HOUSES}/Roof - Tiled - 6x4 - Shaded.png`,
  roofThatch: `${HOUSES}/Roof - Thatch - 6x4 - Shaded.png`,
  stall: `${MARKET}/Stall - Produce 1.0.webp`,
  stallFish: `${MARKET}/Stall - Fish 1.0.webp`,
  stallCloth: `${MARKET}/Stall - Tailor.webp`,
  tree: `${TREES}/Tree - Top-down - Broadleaf - Medium - Green 1.png`,
  well: `${STATUES}/Fountain - Small - Basic.webp`,
  water: `${RIVER}/Water Tile 1 (8x8).jpg`,
  lilies: `${RIVER}/Lily pads.png`,
  floorRock: `${DUNGEON}/Texture - Floor C - 6x6.jpg`,
  stainA: `${GRIME}/Dirt & Soot/Dirt 1.webp`,
  stainB: `${GRIME}/Dirt & Soot/Dirt 3.webp`,
  rubbleSmall: `${CAVE}/Rubble, small.png`,
  rubbleMedium: `${CAVE}/Rubble, medium.png`,
  pebbles: `${DUNGEON}/Rubble G - 1x1.png`,
  floorGrass: `${ROADS}/8x8 grass texture.jpg`,
  floorForest: `${GROUND}/Texture - Close Hatches - Green Grass.jpg`,
  floorSwamp: `${GROUND}/Texture - Mossy Floor - Green 2.jpg`,
  boulder: `${FOREST}/Mossy Boulder 1 - Green 1.png`,
  boulderTwo: `${FOREST}/Mossy Boulder 4 - Green 1.png`,
  treeTwo: `${TREES}/Tree - Top-down - Broadleaf - Medium - Green 2.png`,
  treeThree: `${TREES}/Tree - Top-down - Broadleaf - Medium - Green 3.png`,
  fern: `${FOREST}/Fern 1 - Green 3.png`,
  foliage: `${FOREST}/Foliage 3 - Green 1.png`,
  bridge: `${RIVER}/Wooden bridge section (7x4).png`,
  stonePillar: `${RIVER}/Stone pillar 1.png`,
  current: `${RIVER}/Current 1.png`,
  currentTwo: `${RIVER}/Current 2.png`,
  currentThree: `${RIVER}/Current 4.png`,
  foam: `${RIVER}/Rapids 4 (2x2).png`,
  sunkenRocks: `${RIVER}/Submerged rocks 1.png`,
  floorSand: `${DESERT}/Textures - 300 DPI/Sand texture - 10x10.jpg`,
  floorSnow: `${DESERT}/Textures - 300 DPI/Sand texture - 10x10.jpg`,
  floorStraw: `${GROUND}/Texture - Wide Hatches - Dry Grass.jpg`,
  floorLeaves: `${GROUND}/Texture - Leaf Litter - Green 1.png`,
  floorFlags: `${HOUSES}/Floor - Flagstone - Tiling - 6x6.png`,
  stone: `${SNOW}/Boulder 6 - 2x2.png`,
  stoneTwo: `${SNOW}/Boulder 9 - 2x2.png`,
  shrub: `${SNOW}/Bush 6 - 2x2.png`,
  cactus: `${DESERT}/Assets - 300 DPI/Cactus - Small 1 - 2x2.png`,
  desertGrass: `${DESERT}/Assets - 300 DPI/Desert grass 1 - 2x2.png`,
  chest: `${CASTLE}/Chest, classic, large, locked.png`,
  chestOpen: `Broken-Furniture-Assets/Assets - 300 DPI (Print)/Storage - Chest 1 - Dark - Broken.webp`,
  trapdoor: `${BUILDING}/Trap Door A - 1x1.png`,
};

const FLOOR_BACKS: Partial<Record<ArtPiece, string>> = {
  floorLeaves: '#6f7a3e',
  floorFlags: '#8a8478',
};

mkdirSync(TARGET, { recursive: true });
for (const piece of ART_PIECE_KEYS) {
  const width = Math.round(ART_PIECES[piece] * ART_PIXELS_PER_SQUARE);
  const output = join(TARGET, `${piece}.webp`);
  const trimmed = !SOURCES[piece].endsWith('.jpg')
    ? sharp(join(SOURCE, SOURCES[piece])).trim()
    : sharp(join(SOURCE, SOURCES[piece]));
  const buffer = await trimmed.toBuffer();
  const sized = sharp(buffer).resize({ width });
  const shaped =
    piece === 'floorSnow'
      ? sized.greyscale().linear(0.45, 150).tint({ r: 236, g: 243, b: 255 })
      : sized;
  const backed = FLOOR_BACKS[piece] ? shaped.flatten({ background: FLOOR_BACKS[piece] }) : shaped;
  const info = await backed.webp({ quality: 86 }).toFile(output);
  console.log(`${piece}: ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
}
