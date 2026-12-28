import Phaser from 'phaser';

export const BACKGROUND_COLOR = '#151824';
const MOTE_COUNT = 36;
const MOTE_COLORS = [0xf6d77a, 0x7fa7ff, 0xc58cff, 0x5fe0c0];
const MOTE_LARGEST_RADIUS = 2.4;
const MOTE_FADE_MILLISECONDS = 4000;
const MOTE_DRIFT_PIXELS = 60;

export class BackdropScene extends Phaser.Scene {
  constructor() {
    super('backdrop');
  }

  create() {
    const { width, height } = this.scale;
    for (let index = 0; index < MOTE_COUNT; index += 1) {
      const color = MOTE_COLORS[index % MOTE_COLORS.length] ?? 0xffffff;
      const mote = this.add
        .circle(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          Phaser.Math.FloatBetween(0.8, MOTE_LARGEST_RADIUS),
          color,
        )
        .setAlpha(0);
      this.tweens.add({
        targets: mote,
        alpha: { from: 0, to: Phaser.Math.FloatBetween(0.2, 0.6) },
        y: mote.y - MOTE_DRIFT_PIXELS,
        duration: MOTE_FADE_MILLISECONDS + Phaser.Math.Between(0, MOTE_FADE_MILLISECONDS),
        delay: Phaser.Math.Between(0, MOTE_FADE_MILLISECONDS),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }
}
