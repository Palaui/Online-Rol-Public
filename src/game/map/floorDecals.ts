import type Phaser from 'phaser';
import { type BattleMap, type MapStyle, terrainAt } from '../../core/map/battleMap.ts';
import type { PropKind } from '../../core/map/props.ts';
import { hash } from '../../core/noise.ts';
import { ART_PIXELS_PER_SQUARE, type ArtPiece, artTextureKey } from './artKit.ts';
import type { TileLayout } from './terrainPainter.ts';

interface DecalLook {
  readonly stains: number;
  readonly stainAlpha: number;
  readonly scatter: number;
  readonly rough: readonly ArtPiece[];
  readonly loose: ArtPiece;
}

const UNDERGROUND: DecalLook = {
  stains: 0.16,
  stainAlpha: 0.32,
  scatter: 0.07,
  rough: ['rubbleSmall', 'rubbleMedium'],
  loose: 'pebbles',
};

const GREEN: DecalLook = {
  stains: 0,
  stainAlpha: 0,
  scatter: 0.06,
  rough: ['foliage', 'fern'],
  loose: 'fern',
};

const DECALS: Partial<Readonly<Record<MapStyle, DecalLook>>> = {
  plains: GREEN,
  rocks: { ...UNDERGROUND, stains: 0.06, stainAlpha: 0.2 },
  desert: { ...GREEN, scatter: 0.04, rough: ['desertGrass'], loose: 'cactus' },
  snow: { ...GREEN, scatter: 0.04, rough: ['shrub'], loose: 'pebbles' },
  forest: { ...GREEN, scatter: 0.1 },
  swamp: { ...GREEN, scatter: 0.08, rough: ['foliage'] },
  cave: UNDERGROUND,
  mine: { ...UNDERGROUND, stains: 0.2 },
  dungeon: { ...UNDERGROUND, stains: 0.12, scatter: 0.05 },
  castle: { ...UNDERGROUND, stains: 0.08, stainAlpha: 0.18, scatter: 0.02 },
  town: { ...UNDERGROUND, stains: 0.1, stainAlpha: 0.2, scatter: 0.03 },
};

const STAINS: readonly ArtPiece[] = ['stainA', 'stainB'];
const STAIN_GROWTH = 1.4;

function stamp(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  piece: ArtPiece,
  x: number,
  y: number,
  config: Phaser.Types.Textures.StampConfig,
) {
  if (scene.textures.exists(artTextureKey(piece))) {
    target.stamp(artTextureKey(piece), undefined, x, y, config);
  }
}

export function paintFloorDecals(
  scene: Phaser.Scene,
  target: Phaser.GameObjects.RenderTexture,
  map: BattleMap,
  layout: TileLayout,
  props: ReadonlyMap<number, PropKind>,
): void {
  const look = DECALS[map.style];
  if (!look) {
    return;
  }
  const { size, left, top } = layout;
  const scale = size / ART_PIXELS_PER_SQUARE;
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const terrain = terrainAt(map, { x, y });
      if (terrain === 'wall' || terrain === 'water' || terrain === null) {
        continue;
      }
      const kind = props.get(y * map.width + x);
      if (kind === 'path' || kind === 'rug' || kind === 'planks') {
        continue;
      }
      const roll = (salt: number) => hash(x, y, salt);
      const cx = left + (x + 0.5) * size;
      const cy = top + (y + 0.5) * size;
      const angle = roll(352) * 360;
      if (roll(350) < look.stains) {
        stamp(scene, target, STAINS[Math.floor(roll(351) * STAINS.length)] ?? 'stainA', cx, cy, {
          scale: scale * (0.8 + roll(353) * STAIN_GROWTH),
          angle,
          alpha: look.stainAlpha,
        });
      }
      if (terrain === 'difficult') {
        stamp(
          scene,
          target,
          look.rough[Math.floor(roll(354) * look.rough.length)] ?? 'rubbleSmall',
          cx,
          cy,
          {
            scale,
            angle,
          },
        );
      } else if (roll(355) < look.scatter) {
        stamp(
          scene,
          target,
          look.loose,
          cx + (roll(356) - 0.5) * size * 0.5,
          cy + (roll(357) - 0.5) * size * 0.5,
          {
            scale,
            angle,
          },
        );
      }
    }
  }
}
