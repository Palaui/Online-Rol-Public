import type Phaser from 'phaser';

const NAME_SIZE_SHARE = 0.22;
const SMALLEST_NAME = 9;

export function shortName(name: string): string {
  return name.split(',')[0]?.trim() ?? name;
}

export class NameLabels {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly kept = new Map<string, Phaser.GameObjects.Text>();
  private readonly used = new Set<string>();
  private textScale = 1;

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  scaleText(scale: number): void {
    this.textScale = scale;
  }

  show(id: string, words: string, x: number, y: number, size: number): void {
    const key = `${id}|${words}`;
    const label =
      this.kept.get(key) ??
      this.scene.add
        .text(x, y, words, {
          fontFamily: 'system-ui, sans-serif',
          fontStyle: 'bold',
          color: '#fbf6ea',
          stroke: '#1a1612',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0)
        .setDepth(this.depth);
    this.kept.set(key, label);
    this.used.add(key);
    label
      .setPosition(x, y)
      .setFontSize(Math.max(SMALLEST_NAME, size * NAME_SIZE_SHARE) * this.textScale)
      .setVisible(true);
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
