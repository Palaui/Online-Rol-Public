import type Phaser from 'phaser';
import { decorEntry } from '../../content/decorCatalogue.ts';
import type { GroundKind, GroundMark } from '../../core/map/battleMap.ts';
import type { ArtLoader } from './ArtLoader.ts';
import { decorKey } from './decorArt.ts';
import type { TileLayout } from './terrainPainter.ts';

interface GroundLook {
  readonly pieces: readonly string[];
  readonly fill: number;
  readonly turn: number;
  readonly alpha: number;
}

const LOOKS: Readonly<Record<GroundKind, GroundLook>> = {
  fire: {
    pieces: ['damage-fire-7-1x1', 'damage-fire-5-2x2', 'damage-fire-6-2x2'],
    fill: 1.15,
    turn: 30,
    alpha: 1,
  },
  ice: {
    pieces: ['snow-ice-crack-1-5x3', 'snow-ice-crack-2-4x4', 'snow-ice-crack-3-4x5'],
    fill: 1.1,
    turn: 180,
    alpha: 0.9,
  },
  smoke: {
    pieces: ['damage-dust-cloud-12-1x1', 'damage-dust-cloud-13-1x1', 'damage-dust-cloud-8-2x2'],
    fill: 1.6,
    turn: 180,
    alpha: 0.85,
  },
  rubble: {
    pieces: ['cave-rubble-small', 'dungeon-rubble-g-1x1', 'building-rubble-6-1x1'],
    fill: 0.95,
    turn: 180,
    alpha: 1,
  },
};

export const GROUND_PIECES = Object.values(LOOKS).flatMap((look) => look.pieces);

function jitter(column: number, row: number, salt: number): number {
  const value = Math.sin(column * 127.1 + row * 311.7 + salt * 74.7) * 43_758.545;
  return value - Math.floor(value);
}

export class ScorchArt {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly art: ArtLoader;
  private readonly shown = new Map<string, Phaser.GameObjects.Image>();

  constructor(scene: Phaser.Scene, depth: number, art: ArtLoader) {
    this.scene = scene;
    this.depth = depth;
    this.art = art;
  }

  draw(scorched: Readonly<Record<string, GroundMark>> | undefined, layout: TileLayout): void {
    const marks = Object.entries(scorched ?? {});
    if (marks.length > 0) {
      this.art.loadPieces(GROUND_PIECES);
    }
    const kept = new Set<string>();
    for (const [key, mark] of marks) {
      const [column = 0, row = 0] = key.split(',').map(Number);
      const look = LOOKS[mark.kind];
      const piece = look.pieces[Math.floor(jitter(column, row, 1) * look.pieces.length)] ?? '';
      const texture = decorKey(piece);
      const entry = decorEntry(piece);
      if (!entry || !this.scene.textures.exists(texture)) {
        continue;
      }
      const id = `${key}|${mark.kind}`;
      kept.add(id);
      const image = this.shown.get(id) ?? this.scene.add.image(0, 0, texture).setDepth(this.depth);
      this.shown.set(id, image);
      const span = (layout.size * look.fill) / Math.max(entry.w, entry.h);
      image
        .setTexture(texture)
        .setVisible(true)
        .setPosition(
          layout.left + (column + 0.5) * layout.size,
          layout.top + (row + 0.5) * layout.size,
        )
        .setDisplaySize(entry.w * span, entry.h * span)
        .setAngle((jitter(column, row, 2) - 0.5) * look.turn)
        .setAlpha(look.alpha);
    }
    for (const [id, image] of this.shown) {
      if (!kept.has(id)) {
        image.destroy();
        this.shown.delete(id);
      }
    }
  }
}
