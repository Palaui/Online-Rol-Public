import type Phaser from 'phaser';
import { layOutLabels } from './labelLayout.ts';

const LABEL_COLOUR = '#3a4656';
const LABEL_STROKE = '#ffffff';
const LABEL_FONT = 'system-ui, sans-serif';

export interface LabelSpot {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly words: string;
  readonly pixels: number;
  readonly dim: boolean;
  readonly mark: number;
  readonly above?: number;
}

export class WorldLabels {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly kept = new Map<string, Phaser.GameObjects.Text>();
  private readonly used = new Set<string>();

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  private labelOf(spot: LabelSpot): Phaser.GameObjects.Text {
    const key = `${spot.id}|${spot.pixels}|${spot.words}`;
    const label =
      this.kept.get(key) ??
      this.scene.add
        .text(spot.x, spot.y, spot.words, {
          fontFamily: LABEL_FONT,
          fontStyle: 'bold',
          fontSize: `${spot.pixels * 2}px`,
          color: LABEL_COLOUR,
          stroke: LABEL_STROKE,
          strokeThickness: 5,
        })
        .setDepth(this.depth);
    this.kept.set(key, label);
    this.used.add(key);
    return label;
  }

  showAll(spots: readonly LabelSpot[], zoom: number): void {
    const scale = 0.5 / zoom;
    const ordered = [...spots].sort((a, b) => Number(a.dim) - Number(b.dim));
    const labels = new Map(ordered.map((spot) => [spot.id, this.labelOf(spot)]));
    const placed = new Map(
      layOutLabels(
        ordered.map((spot) => {
          const label = labels.get(spot.id);
          return {
            id: spot.id,
            x: spot.x,
            y: spot.y,
            width: (label?.width ?? 0) * scale,
            height: (label?.height ?? 0) * scale,
            mark: spot.mark,
            ...(spot.above === undefined ? {} : { above: spot.above }),
          };
        }),
        this.scene.cameras.main.worldView,
      ).map((spot) => [spot.id, spot]),
    );
    for (const spot of ordered) {
      const label = labels.get(spot.id);
      const place = placed.get(spot.id);
      if (!label) {
        continue;
      }
      if (!place) {
        label.setVisible(false);
        continue;
      }
      label
        .setOrigin(place.origin[0], place.origin[1])
        .setPosition(place.x, place.y)
        .setScale(scale)
        .setAlpha(spot.dim ? 0.7 : 1)
        .setVisible(true);
    }
  }

  dropUnused(): void {
    for (const [key, label] of this.kept) {
      if (!this.used.has(key)) {
        label.destroy();
        this.kept.delete(key);
      }
    }
    this.used.clear();
  }
}
