import type Phaser from 'phaser';
import type { Facing } from '../../core/fight/fight.ts';
import { TAP_SLOP } from '../gestures.ts';

const STICK_RADIUS = 46;
const STICK_KNOB = 20;
const STICK_DEAD = 14;
const STICK_BACK = 0x10121b;
const STICK_FRONT = 0xf2e6c8;

export interface MapSteering {
  readonly hold: (facing: Facing | null) => void;
  readonly active: () => boolean;
}

export class Joystick {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly steer: MapSteering;
  private from: { x: number; y: number } | null = null;

  constructor(scene: Phaser.Scene, depth: number, steer: MapSteering) {
    this.graphics = scene.add.graphics().setDepth(depth);
    this.steer = steer;
  }

  press(pointer: Phaser.Input.Pointer, allowed: boolean) {
    this.from = allowed && this.steer.active() ? { x: pointer.x, y: pointer.y } : null;
  }

  drag(pointer: Phaser.Input.Pointer, dragging: boolean): 'none' | 'held' | 'steered' {
    const from = this.from;
    if (!from) {
      return 'none';
    }
    const dx = pointer.x - from.x;
    const dy = pointer.y - from.y;
    const length = Math.hypot(dx, dy);
    if (!dragging && length <= TAP_SLOP) {
      return 'held';
    }
    this.steer.hold(facingOf(dx, dy, length));
    const reach = Math.min(length, STICK_RADIUS);
    const knobX = length > 0 ? from.x + (dx / length) * reach : from.x;
    const knobY = length > 0 ? from.y + (dy / length) * reach : from.y;
    this.graphics
      .clear()
      .fillStyle(STICK_BACK, 0.35)
      .fillCircle(from.x, from.y, STICK_RADIUS)
      .lineStyle(2, STICK_FRONT, 0.7)
      .strokeCircle(from.x, from.y, STICK_RADIUS)
      .fillStyle(STICK_FRONT, 0.85)
      .fillCircle(knobX, knobY, STICK_KNOB);
    return 'steered';
  }

  release() {
    if (this.from) {
      this.steer.hold(null);
    }
    this.from = null;
    this.graphics.clear();
  }
}

function facingOf(dx: number, dy: number, length: number): Facing | null {
  if (length < STICK_DEAD) {
    return null;
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  return dy > 0 ? 'down' : 'up';
}
