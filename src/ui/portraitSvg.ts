import type { PortraitShape } from '../core/character/portraitShapes.ts';

const number = (value: number) => value.toFixed(1);

function paintOf(shape: PortraitShape, scale: number): string {
  return [
    `fill="${shape.fill ?? 'none'}"`,
    shape.stroke ? `stroke="${shape.stroke}"` : '',
    shape.stroke ? `stroke-width="${number((shape.width ?? 0.03) * scale)}"` : '',
    shape.opacity === undefined ? '' : `opacity="${shape.opacity}"`,
    'stroke-linejoin="round" stroke-linecap="round"',
  ]
    .filter(Boolean)
    .join(' ');
}

export function portraitSvg(shapes: readonly PortraitShape[], scale: number): string {
  return shapes
    .map((shape) => {
      const paint = paintOf(shape, scale);
      switch (shape.kind) {
        case 'circle':
          return `<circle cx="${number(shape.x * scale)}" cy="${number(shape.y * scale)}" r="${number(shape.r * scale)}" ${paint}/>`;
        case 'ellipse':
          return `<ellipse cx="${number(shape.x * scale)}" cy="${number(shape.y * scale)}" rx="${number(shape.rx * scale)}" ry="${number(shape.ry * scale)}" ${paint}/>`;
        default: {
          const points = shape.points
            .map(([x, y]) => `${number(x * scale)},${number(y * scale)}`)
            .join(' ');
          return `<${shape.closed ? 'polygon' : 'polyline'} points="${points}" ${paint}/>`;
        }
      }
    })
    .join('');
}
