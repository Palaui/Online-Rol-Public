import type { MapStyle } from '../../core/map/battleMap.ts';

export interface Palette {
  readonly floor: number;
  readonly speckDark: number;
  readonly speckLight: number;
  readonly wallTop: number;
  readonly wallFace: number;
  readonly wallEdge: number;
  readonly mortar: number;
  readonly waterDeep: number;
  readonly waterShallow: number;
  readonly waterWave: number;
  readonly waterFoam: number;
  readonly earth: number;
  readonly earthDark: number;
  readonly grass: number;
  readonly grassDark: number;
  readonly pebble: number;
}

const CLEAR_WATER = {
  waterDeep: 0x22558f,
  waterShallow: 0x2c66aa,
  waterWave: 0x8fc3ff,
  waterFoam: 0xd8ecff,
} as const;

export const PALETTES: Readonly<Record<MapStyle, Palette>> = {
  plains: {
    floor: 0x86ad5a,
    speckDark: 0x6f9646,
    speckLight: 0xa3c777,
    wallTop: 0x9a9c92,
    wallFace: 0x6c6e66,
    wallEdge: 0xd2d4ca,
    mortar: 0x4c4e48,
    ...CLEAR_WATER,
    earth: 0x7d6743,
    earthDark: 0x5f4d31,
    grass: 0x5f8a36,
    grassDark: 0x4a7029,
    pebble: 0xb3ad9f,
  },
  forest: {
    floor: 0x5d7f3f,
    speckDark: 0x4b6a31,
    speckLight: 0x7a9a55,
    wallTop: 0x2f5a2a,
    wallFace: 0x4a3220,
    wallEdge: 0x7fa85a,
    mortar: 0x2b1d12,
    ...CLEAR_WATER,
    earth: 0x5a5530,
    earthDark: 0x433f22,
    grass: 0x3f6b2a,
    grassDark: 0x2f5420,
    pebble: 0x8d8a78,
  },
  rocks: {
    floor: 0x939a74,
    speckDark: 0x7c8360,
    speckLight: 0xaab18c,
    wallTop: 0x7f7c76,
    wallFace: 0x55524d,
    wallEdge: 0xc2beb5,
    mortar: 0x3a3834,
    ...CLEAR_WATER,
    earth: 0x7d725a,
    earthDark: 0x625944,
    grass: 0x6f8040,
    grassDark: 0x56662f,
    pebble: 0xb8b3a8,
  },
  desert: {
    floor: 0xd9c08c,
    speckDark: 0xc3a873,
    speckLight: 0xead4a4,
    wallTop: 0xa77d4d,
    wallFace: 0x7b5735,
    wallEdge: 0xe2c08e,
    mortar: 0x5a3e25,
    ...CLEAR_WATER,
    earth: 0xc9a76c,
    earthDark: 0xb08f57,
    grass: 0x9c9a4a,
    grassDark: 0x807d38,
    pebble: 0xe9dcc0,
  },
  snow: {
    floor: 0xe3eaf0,
    speckDark: 0xc6d3de,
    speckLight: 0xffffff,
    wallTop: 0x6f7784,
    wallFace: 0x4b525d,
    wallEdge: 0xe8eef4,
    mortar: 0x353a42,
    waterDeep: 0x4f88b0,
    waterShallow: 0x6fa6cc,
    waterWave: 0xd8ecff,
    waterFoam: 0xffffff,
    earth: 0xc7d4e0,
    earthDark: 0xadbccb,
    grass: 0x9fb2c4,
    grassDark: 0x8599ad,
    pebble: 0x7d8794,
  },
  swamp: {
    floor: 0x67703f,
    speckDark: 0x545c32,
    speckLight: 0x7d8650,
    wallTop: 0x3f4a2b,
    wallFace: 0x2d2a1c,
    wallEdge: 0x7d8a52,
    mortar: 0x1f1d13,
    waterDeep: 0x34523f,
    waterShallow: 0x46684f,
    waterWave: 0x9cbf8f,
    waterFoam: 0xc6d9b2,
    earth: 0x4f4430,
    earthDark: 0x3b3222,
    grass: 0x7d8b3f,
    grassDark: 0x64712f,
    pebble: 0x8a8670,
  },
  cave: {
    floor: 0x4f4943,
    speckDark: 0x3e3934,
    speckLight: 0x645d55,
    wallTop: 0x221e1b,
    wallFace: 0x14110f,
    wallEdge: 0x75695c,
    mortar: 0x0a0807,
    waterDeep: 0x12303f,
    waterShallow: 0x1d4458,
    waterWave: 0x6f9db5,
    waterFoam: 0xa8c6d4,
    earth: 0x4a4034,
    earthDark: 0x372f26,
    grass: 0x5d7040,
    grassDark: 0x485a31,
    pebble: 0x7c746a,
  },
  mine: {
    floor: 0x5e4d3d,
    speckDark: 0x4c3e31,
    speckLight: 0x74614e,
    wallTop: 0x2c2620,
    wallFace: 0x1b1713,
    wallEdge: 0x9a7650,
    mortar: 0x0c0a08,
    waterDeep: 0x2a4545,
    waterShallow: 0x355756,
    waterWave: 0x86aaa6,
    waterFoam: 0xb6cdc8,
    earth: 0x6b5843,
    earthDark: 0x524333,
    grass: 0x6b6a40,
    grassDark: 0x555430,
    pebble: 0x9c8f7d,
  },
  dungeon: {
    floor: 0x5d6780,
    speckDark: 0x4a5268,
    speckLight: 0x707b96,
    wallTop: 0x262a3b,
    wallFace: 0x121420,
    wallEdge: 0x8890a8,
    mortar: 0x05060a,
    ...CLEAR_WATER,
    earth: 0x6a5636,
    earthDark: 0x54432a,
    grass: 0x7fa64a,
    grassDark: 0x5f8536,
    pebble: 0x9a9488,
  },
  castle: {
    floor: 0x8a8272,
    speckDark: 0x766f60,
    speckLight: 0x9e9686,
    wallTop: 0x3c3832,
    wallFace: 0x25221e,
    wallEdge: 0xb4aa94,
    mortar: 0x110f0c,
    ...CLEAR_WATER,
    earth: 0x6f5c3e,
    earthDark: 0x57482f,
    grass: 0x7a9a48,
    grassDark: 0x5d7d36,
    pebble: 0xa39c8e,
  },
  town: {
    floor: 0x9a8f78,
    speckDark: 0x857a64,
    speckLight: 0xaea48c,
    wallTop: 0x4a4038,
    wallFace: 0x2e2822,
    wallEdge: 0xc0b49c,
    mortar: 0x15120e,
    ...CLEAR_WATER,
    earth: 0x7d6743,
    earthDark: 0x5f4d31,
    grass: 0x7a9a48,
    grassDark: 0x5d7d36,
    pebble: 0xb0a898,
  },
};

export function shade(color: number, amount: number): number {
  const channel = (shift: number) => {
    const value = (color >> shift) & 0xff;
    return Math.max(0, Math.min(255, Math.round(value * (1 + amount))));
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
