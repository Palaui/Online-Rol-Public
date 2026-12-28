import Phaser from 'phaser';
import { shouted } from '../../core/scenes/stage.ts';

const WIDTH_SHARE = 0.9;
const HEIGHT_SHARE = 0.55;
const SHOUT_GROWTH = 1.35;
const TAIL_SHARE = 0.22;
const DOT_SHARE = 0.075;
const DOT_GAP_SHARE = 0.22;
const DOT_HOP_SHARE = 0.08;
const DOTS = 3;
const DOT_MS = 900;
const POP_MS = 220;
const SPIKES = 12;
const SPIKE_REACH = 0.28;
const PAPER = 0xfbf6ea;
const INK = 0x1a1612;
const SHOUT_PAPER = 0xd8432f;
const SHOUT_INK = 0x5e120a;

export interface Saying {
  readonly who: string;
  readonly text: string;
}

function popScale(share: number): number {
  const overshoot = 1.7;
  const t = share - 1;
  return 1 + (overshoot + 1) * t ** 3 + overshoot * t ** 2;
}

export class SpeechBubble {
  private readonly box: Phaser.GameObjects.Container;
  private readonly shape: Phaser.GameObjects.Graphics;
  private readonly dots: Phaser.GameObjects.Arc[];
  private key = '';
  private shownAt = 0;
  private drawn = '';
  private centreY = 0;
  private gap = 0;
  private hop = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
  ) {
    this.shape = scene.add.graphics();
    this.dots = Array.from({ length: DOTS }, () => scene.add.circle(0, 0, 1, INK));
    this.box = scene.add
      .container(0, 0, [this.shape, ...this.dots])
      .setDepth(depth)
      .setVisible(false);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: DOT_MS,
      repeat: -1,
      onUpdate: (tween) => this.moveDots(tween.getValue() ?? 0),
    });
  }

  show(saying: Saying, tip: { readonly x: number; readonly y: number }, size: number): void {
    const now = this.scene.time.now;
    const key = `${saying.who}|${saying.text}`;
    if (key !== this.key) {
      this.key = key;
      this.shownAt = now;
    }
    const loud = shouted(saying.text);
    const drawn = `${loud}|${Math.round(size)}`;
    if (drawn !== this.drawn) {
      this.drawn = drawn;
      this.drawBody(size, loud);
    }
    const share = Math.min(1, (now - this.shownAt) / POP_MS);
    this.box.setPosition(tip.x, tip.y).setScale(popScale(share)).setVisible(true);
  }

  hide(): void {
    this.key = '';
    this.box.setVisible(false);
  }

  private drawBody(size: number, loud: boolean): void {
    const growth = loud ? SHOUT_GROWTH : 1;
    const width = size * WIDTH_SHARE * growth;
    const height = size * HEIGHT_SHARE * growth;
    const tail = size * TAIL_SHARE;
    const shape = this.shape;
    this.centreY = -tail - height / 2;
    this.gap = size * DOT_GAP_SHARE * growth;
    this.hop = size * DOT_HOP_SHARE;
    shape.clear();
    shape.fillStyle(loud ? SHOUT_PAPER : PAPER, 1);
    shape.lineStyle(2, loud ? SHOUT_INK : INK, 1);
    const half = tail * 0.5;
    shape.fillTriangle(-half, this.centreY, half, this.centreY, 0, 0);
    shape.lineBetween(-half, -tail, 0, 0);
    shape.lineBetween(half, -tail, 0, 0);
    if (loud) {
      const points = Array.from({ length: SPIKES * 2 }, (_, index) => {
        const angle = (index / (SPIKES * 2)) * Math.PI * 2;
        const reach = index % 2 === 0 ? 1 + SPIKE_REACH : 1;
        return new Phaser.Math.Vector2(
          Math.cos(angle) * (width / 2) * reach,
          this.centreY + Math.sin(angle) * (height / 2) * reach,
        );
      });
      shape.fillPoints(points, true);
      shape.strokePoints(points, true);
    } else {
      const radius = height / 2;
      shape.fillRoundedRect(-width / 2, this.centreY - radius, width, height, radius);
      shape.strokeRoundedRect(-width / 2, this.centreY - radius, width, height, radius);
    }
    for (const dot of this.dots) {
      dot.setRadius(size * DOT_SHARE * growth).setFillStyle(loud ? 0xffffff : INK);
    }
    this.moveDots(0);
  }

  private moveDots(phase: number): void {
    this.dots.forEach((dot, index) => {
      const own = (phase - index / (DOTS * 2) + 1) % 1;
      const lift = own < 0.5 ? Math.sin(own * 2 * Math.PI) * this.hop : 0;
      dot.setPosition((index - (DOTS - 1) / 2) * this.gap, this.centreY - lift);
    });
  }
}
