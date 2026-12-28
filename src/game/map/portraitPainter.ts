import Phaser from 'phaser';
import type { PortraitShape } from '../../core/character/portraitShapes.ts';

const colour = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

export function paintPortrait(
  graphics: Phaser.GameObjects.Graphics,
  shapes: readonly PortraitShape[],
  x: number,
  y: number,
  radius: number,
): void {
  for (const shape of shapes) {
    const alpha = shape.opacity ?? 1;
    if (shape.fill) {
      graphics.fillStyle(colour(shape.fill), alpha);
    }
    if (shape.stroke) {
      graphics.lineStyle(Math.max(1, (shape.width ?? 0.03) * radius), colour(shape.stroke), alpha);
    }
    switch (shape.kind) {
      case 'circle':
        if (shape.fill) {
          graphics.fillCircle(x + shape.x * radius, y + shape.y * radius, shape.r * radius);
        }
        if (shape.stroke) {
          graphics.strokeCircle(x + shape.x * radius, y + shape.y * radius, shape.r * radius);
        }
        break;
      case 'ellipse':
        if (shape.fill) {
          graphics.fillEllipse(
            x + shape.x * radius,
            y + shape.y * radius,
            shape.rx * radius * 2,
            shape.ry * radius * 2,
          );
        }
        if (shape.stroke) {
          graphics.strokeEllipse(
            x + shape.x * radius,
            y + shape.y * radius,
            shape.rx * radius * 2,
            shape.ry * radius * 2,
          );
        }
        break;
      default: {
        const first = shape.points[0];
        if (!first) {
          break;
        }
        graphics.beginPath();
        graphics.moveTo(x + first[0] * radius, y + first[1] * radius);
        for (const [px, py] of shape.points.slice(1)) {
          graphics.lineTo(x + px * radius, y + py * radius);
        }
        if (shape.closed) {
          graphics.closePath();
          if (shape.fill) {
            graphics.fillPath();
          }
        }
        if (shape.stroke) {
          graphics.strokePath();
        }
      }
    }
  }
}
