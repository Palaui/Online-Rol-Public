import type { Stat } from '../gems/gems.ts';
import type { BedroomRole } from './bedroomRoles.ts';

export const RESTED_BONUS = 1;

interface RoomPiece {
  readonly piece: string;
  readonly hue?: number;
  readonly scale?: number;
}

interface RoomStyle {
  readonly icon: string;
  readonly rarity: number;
  readonly rested: Stat;
  readonly pieces: Readonly<Partial<Record<BedroomRole, RoomPiece>>>;
}

export const ROOM_STYLES: Readonly<Record<string, RoomStyle>> = {
  forest: {
    rarity: 0,
    icon: '🌲',
    rested: 'perception',
    pieces: {
      bed: { piece: 'furniture-bed-pattern-7-g', hue: 90 },
      rug: { piece: 'castle-decoration-bear-skin-rug', scale: 0.8 },
      chest: { piece: 'camp-tanning-rack', scale: 0.9 },
      candle: { piece: 'furniture-light-lantern-lit' },
      glow: { piece: 'light-light-blob-2-warm', hue: 60 },
      wardrobe: { piece: 'camp-hunters-skinning-rack' },
      extra: { piece: 'forest-fern-5-green-3' },
    },
  },
  library: {
    rarity: 1,
    icon: '📚',
    rested: 'initiative',
    pieces: {
      bed: { piece: 'furniture-bed-pattern-1-d', hue: 210 },
      rug: { piece: 'castle-decoration-rug-carpet-square', hue: 180 },
      chest: { piece: 'castle-clutter-book', scale: 1.2 },
      candle: { piece: 'furniture-light-candle-cluster-lit', scale: 0.6 },
      wardrobe: { piece: 'castle-shelf-bookshelf-1' },
      extra: { piece: 'furniture-clutter-book-pile-3-a' },
    },
  },
  armoury: {
    rarity: 2,
    icon: '⚔️',
    rested: 'damage',
    pieces: {
      bed: { piece: 'castle-bed-small-single-cot' },
      rug: { piece: 'castle-decoration-rug-carpet-long', hue: 330, scale: 0.8 },
      chest: { piece: 'treasure-chest-1x1-3', scale: 0.8 },
      candle: { piece: 'castle-clutter-light-lantern', scale: 0.7 },
      glow: { piece: 'light-light-blob-2-warm', hue: 330 },
      wardrobe: { piece: 'furniture-weapon-rack-2-dark' },
      extra: { piece: 'furniture-weapon-rack-1-dark' },
    },
  },
  vein: {
    rarity: 3,
    icon: '💎',
    rested: 'armourClass',
    pieces: {
      bed: { piece: 'furniture-bed-pattern-1-e', hue: 240 },
      rug: { piece: 'castle-decoration-rug-carpet-square', hue: 240 },
      chest: { piece: 'treasure-chest-1x1-7', scale: 0.8 },
      candle: { piece: 'treasure-crystal-1x1-3', scale: 0.6 },
      glow: { piece: 'light-light-blob-2-cold' },
      extra: { piece: 'treasure-crystals-1x1-2' },
    },
  },
};

export function isRoomStyle(value: unknown): value is string {
  return typeof value === 'string' && value in ROOM_STYLES;
}
