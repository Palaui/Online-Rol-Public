import type Phaser from 'phaser';
import { vendorPortrait } from '../../core/map/personFace.ts';
import type { Vendor } from '../../core/shops/shops.ts';
import { paintBadges, vendorBadges } from './personBadges.ts';
import { paintPersonToken } from './personToken.ts';
import type { TileLayout } from './terrainPainter.ts';

const VENDOR_RING = 0xd9a43a;
export function paintVendors(
  graphics: Phaser.GameObjects.Graphics,
  vendors: readonly Vendor[],
  layout: TileLayout,
  chosen: string | null,
): void {
  const { size, left, top } = layout;
  for (const vendor of vendors) {
    const px = left + vendor.tile.x * size;
    const py = top + vendor.tile.y * size;
    paintPersonToken(
      graphics,
      { px, py, size },
      vendorPortrait(vendor),
      VENDOR_RING,
      vendor.id === chosen,
    );
    paintBadges(graphics, vendorBadges(vendor), px + size * 0.5, py - size * 0.04, size);
  }
}
