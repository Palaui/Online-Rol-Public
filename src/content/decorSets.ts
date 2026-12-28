import type { DecorLayer, DecorPiece } from '../core/map/decor.ts';
import { decorEntry } from './decorCatalogue.ts';

interface SetPiece {
  readonly piece: string;
  readonly dx: number;
  readonly dy: number;
  readonly size: number;
  readonly angle?: number;
  readonly layer?: DecorLayer;
}

interface DecorSet {
  readonly id: string;
  readonly pieces: readonly SetPiece[];
}

interface ScatterSet {
  readonly id: string;
  readonly pieces: readonly string[];
  readonly size: readonly [number, number];
  readonly layer: DecorLayer;
}

const cups = (dx: number, dy: number): SetPiece[] => [
  { piece: 'food-cup-1', dx: dx - 0.18, dy: dy - 0.1, size: 0.16, angle: 20 },
  { piece: 'food-cup-3', dx: dx + 0.2, dy: dy + 0.12, size: 0.16, angle: -30 },
  { piece: 'food-bread-3', dx: dx + 0.05, dy: dy - 0.05, size: 0.24 },
];

export const DECOR_SETS: readonly DecorSet[] = [
  {
    id: 'table',
    pieces: [{ piece: 'tavern-dining-table-7', dx: 0, dy: 0, size: 1.7 }, ...cups(0, 0)],
  },
  {
    id: 'longTable',
    pieces: [
      { piece: 'tavern-bench-dining-table-4', dx: 0, dy: 0, size: 1.6 },
      ...cups(0, -0.3),
      ...cups(0, 0.35),
    ],
  },
  {
    id: 'barrels',
    pieces: [
      { piece: 'castle-barrel-1', dx: -0.3, dy: -0.25, size: 0.55 },
      { piece: 'castle-barrel-2', dx: 0.3, dy: -0.2, size: 0.55 },
      { piece: 'castle-barrel-1', dx: 0, dy: 0.3, size: 0.55, angle: 40 },
      { piece: 'furniture-clutter-sacks-1', dx: 0.55, dy: 0.45, size: 0.7, angle: -20 },
    ],
  },
  {
    id: 'crates',
    pieces: [
      { piece: 'furniture-storage-crate-1-dark', dx: -0.3, dy: 0, size: 0.8, angle: 5 },
      { piece: 'furniture-storage-crate-2-dark', dx: 0.4, dy: -0.15, size: 0.7, angle: -10 },
      { piece: 'furniture-storage-crate-4-dark', dx: 0.15, dy: 0.5, size: 0.6, angle: 25 },
    ],
  },
  {
    id: 'hearth',
    pieces: [
      { piece: 'building-fireplace-lit-3x2', dx: 0, dy: -0.4, size: 1.6 },
      { piece: 'castle-decoration-bear-skin-rug', dx: 0, dy: 0.7, size: 1.6, layer: 'floor' },
      { piece: 'castle-firewood-pile', dx: 1.0, dy: -0.2, size: 0.8 },
      { piece: 'light-light-fireplace-1', dx: 0, dy: 0.5, size: 2.4, layer: 'over' },
    ],
  },
  {
    id: 'campfire',
    pieces: [
      { piece: 'camp-firepit', dx: 0, dy: 0, size: 1.2 },
      { piece: 'camp-fallen-log-seat', dx: 0, dy: -1.05, size: 1.4 },
      { piece: 'camp-bedroll-1', dx: 1.2, dy: 0.4, size: 1.2, angle: 70 },
      { piece: 'camp-cooking-pot-pan', dx: -1.0, dy: 0.5, size: 0.8 },
      { piece: 'light-light-blob-1-warm', dx: 0, dy: 0, size: 3, layer: 'over' },
    ],
  },
  {
    id: 'tent',
    pieces: [
      { piece: 'camp-canvas-tent-2', dx: 0, dy: 0, size: 2.6 },
      { piece: 'camp-bedroll-2', dx: 1.4, dy: 0.6, size: 1.2, angle: 10 },
      { piece: 'camp-camping-backpack', dx: -1.2, dy: 0.9, size: 0.7 },
    ],
  },
  {
    id: 'bed',
    pieces: [
      { piece: 'furniture-bed-pattern-1-a', dx: 0, dy: 0, size: 2 },
      { piece: 'tavern-side-table-1', dx: 0.95, dy: -0.6, size: 0.6 },
      { piece: 'furniture-light-candle-small-lit', dx: 0.95, dy: -0.65, size: 0.25 },
    ],
  },
  {
    id: 'library',
    pieces: [
      { piece: 'furniture-storage-bookshelf-1-a-dark', dx: -0.55, dy: 0, size: 1.05 },
      { piece: 'furniture-storage-bookshelf-2-dark', dx: 0.55, dy: 0, size: 1.05 },
      { piece: 'furniture-clutter-book-pile-1-a', dx: -0.2, dy: 0.55, size: 0.5, angle: 20 },
      { piece: 'furniture-clutter-book-pile-5-a', dx: 0.5, dy: 0.6, size: 0.6, angle: -15 },
    ],
  },
  {
    id: 'altar',
    pieces: [
      { piece: 'furniture-feature-altar-gold', dx: 0, dy: 0, size: 0.9 },
      { piece: 'furniture-light-candle-stand-lit', dx: -0.85, dy: 0, size: 0.55 },
      { piece: 'furniture-light-candle-stand-lit', dx: 0.85, dy: 0, size: 0.55 },
      { piece: 'light-light-blob-2-warm', dx: 0, dy: 0.3, size: 2.2, layer: 'over' },
    ],
  },
  {
    id: 'webs',
    pieces: [
      { piece: 'furniture-clutter-webs-1-thin', dx: 0, dy: 0, size: 1.6, layer: 'floor' },
      { piece: 'furniture-clutter-webs-12-thin', dx: 0.6, dy: 0.5, size: 0.8, layer: 'floor' },
    ],
  },
];

export const SCATTER_SETS: readonly ScatterSet[] = [
  {
    id: 'grass',
    pieces: [
      'forest-fern-6-green-3',
      'forest-fern-7-green-3',
      'forest-foliage-13-green-1',
      'forest-bush-8-green-1',
    ],
    size: [0.4, 0.8],
    layer: 'floor',
  },
  {
    id: 'flowers',
    pieces: [
      'forest-flower-1',
      'forest-flower-2',
      'forest-flower-3',
      'forest-flower-4',
      'forest-flowers-4',
      'forest-flowers-6',
    ],
    size: [0.35, 0.7],
    layer: 'floor',
  },
  {
    id: 'ferns',
    pieces: [
      'forest-fern-1-green-3',
      'forest-fern-2-green-3',
      'forest-fern-3-green-1',
      'forest-fern-4-green-1',
      'forest-fern-5-green-3',
    ],
    size: [0.7, 1.1],
    layer: 'object',
  },
  {
    id: 'mushrooms',
    pieces: [
      'forest-mushroom-14-red',
      'forest-mushroom-18-orange',
      'forest-fungi-25-white',
      'forest-mushroom-13-red',
      'forest-fungi-24-white',
    ],
    size: [0.35, 0.7],
    layer: 'floor',
  },
  {
    id: 'pebbles',
    pieces: ['dungeon-rubble-g-1x1', 'dungeon-rubble-f-2x2', 'cave-rubble-small'],
    size: [0.35, 0.8],
    layer: 'floor',
  },
  {
    id: 'rubble',
    pieces: [
      'cave-rubble-medium',
      'dungeon-rubble-e-2x2',
      'dungeon-rubble-h-1-2x1',
      'dungeon-rubble-j-2x2',
    ],
    size: [0.8, 1.6],
    layer: 'floor',
  },
  {
    id: 'stains',
    pieces: [
      'grime-dirt-1',
      'grime-dirt-2',
      'grime-dirt-3',
      'grime-dirt-4',
      'grime-dirt-5',
      'grime-dirt-6',
    ],
    size: [0.8, 2],
    layer: 'floor',
  },
  {
    id: 'desert',
    pieces: [
      'desert-desert-grass-2-2x2',
      'desert-desert-shrubs-4-1x1',
      'desert-cactus-small-2-1x1',
    ],
    size: [0.5, 1],
    layer: 'floor',
  },
];

export function brokenSetPieces(): string[] {
  return [
    ...DECOR_SETS.flatMap((set) => set.pieces.map((each) => each.piece)),
    ...SCATTER_SETS.flatMap((set) => set.pieces),
  ].filter((piece) => !decorEntry(piece));
}

export function placedSet(
  set: DecorSet,
  centreX: number,
  centreY: number,
  firstId: number,
): DecorPiece[] {
  return set.pieces.flatMap((each, index) => {
    const entry = decorEntry(each.piece);
    if (!entry) {
      return [];
    }
    const scale = Math.round((each.size / Math.max(entry.w, entry.h, 0.01)) * 100) / 100;
    return [
      {
        id: `decor_${firstId + index}`,
        piece: each.piece,
        centreX: Math.round((centreX + each.dx) * 100) / 100,
        centreY: Math.round((centreY + each.dy) * 100) / 100,
        angle: each.angle ?? 0,
        scale: Math.min(4, Math.max(0.25, scale)),
        flip: false,
        layer: each.layer ?? 'object',
      },
    ];
  });
}

export function scattered(
  set: ScatterSet,
  centreX: number,
  centreY: number,
  firstId: number,
  random: () => number,
  count: number,
  reach: number,
): DecorPiece[] {
  return Array.from({ length: count }, (_, index) => {
    const piece = set.pieces[Math.floor(random() * set.pieces.length)] ?? set.pieces[0] ?? '';
    const entry = decorEntry(piece);
    const turn = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * reach;
    const wanted = set.size[0] + random() * (set.size[1] - set.size[0]);
    const scale = entry ? wanted / Math.max(entry.w, entry.h, 0.01) : 1;
    return {
      id: `decor_${firstId + index}`,
      piece,
      centreX: Math.round((centreX + Math.cos(turn) * distance) * 100) / 100,
      centreY: Math.round((centreY + Math.sin(turn) * distance) * 100) / 100,
      angle: Math.round(random() * 360 - 180),
      scale: Math.round(Math.min(4, Math.max(0.25, scale)) * 100) / 100,
      flip: random() < 0.5,
      layer: set.layer,
    };
  }).filter((piece) => decorEntry(piece.piece));
}
