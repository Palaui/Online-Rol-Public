import type Phaser from 'phaser';
import type { PropKind } from '../../core/map/props.ts';
import type { PropSpot } from './propPalette.ts';
import {
  paintBanner,
  paintFence,
  paintPillar,
  paintRoof,
  paintStatue,
  paintWell,
} from './propsBuilt.ts';
import { paintAltar, paintBench, paintBrazier, paintCandles, paintWindow } from './propsChapel.ts';
import {
  paintAnvil,
  paintBarrel,
  paintCampfire,
  paintCart,
  paintCrate,
  paintHaystack,
  paintShelf,
  paintStall,
  paintTable,
} from './propsGoods.ts';
import {
  paintBones,
  paintCrops,
  paintFlowers,
  paintPath,
  paintPlanks,
  paintRug,
} from './propsGround.ts';
import { paintBush, paintTownTree } from './propsNature.ts';

export type { PropSpot } from './propPalette.ts';

type Graphics = Phaser.GameObjects.Graphics;
const PAINTERS: Readonly<Record<PropKind, (graphics: Graphics, spot: PropSpot) => void>> = {
  roof: paintRoof,
  fence: paintFence,
  stall: paintStall,
  barrel: paintBarrel,
  crate: paintCrate,
  cart: paintCart,
  well: paintWell,
  table: paintTable,
  haystack: paintHaystack,
  tree: paintTownTree,
  bush: paintBush,
  pillar: paintPillar,
  statue: paintStatue,
  anvil: paintAnvil,
  shelf: paintShelf,
  campfire: paintCampfire,
  banner: paintBanner,
  rug: paintRug,
  path: paintPath,
  planks: paintPlanks,
  crops: paintCrops,
  flowers: paintFlowers,
  bones: paintBones,
  altar: paintAltar,
  bench: paintBench,
  brazier: paintBrazier,
  candles: paintCandles,
  window: paintWindow,
  obstacle: () => {},
};

export function paintProp(graphics: Graphics, kind: PropKind, spot: PropSpot): void {
  PAINTERS[kind](graphics, spot);
}
