import { CREATURE_SHAPES } from './creatureShapes.ts';
import { person } from './personShapes.ts';
import type { Portrait } from './portrait.ts';
import type { Paint, Spot } from './portraitPaint.ts';

export type PortraitShape =
  | (Paint & {
      readonly kind: 'circle';
      readonly x: number;
      readonly y: number;
      readonly r: number;
    })
  | (Paint & {
      readonly kind: 'ellipse';
      readonly x: number;
      readonly y: number;
      readonly rx: number;
      readonly ry: number;
    })
  | (Paint & { readonly kind: 'poly'; readonly points: readonly Spot[]; readonly closed: boolean });

export function portraitShapes(portrait: Portrait): readonly PortraitShape[] {
  return portrait.kind === 'person' ? person(portrait) : CREATURE_SHAPES[portrait.creature]();
}
