import type { Creature } from './portrait.ts';
import { arc, BONE, circle, ellipse, INK, inked, line, poly } from './portraitPaint.ts';
import type { PortraitShape } from './portraitShapes.ts';

export const CREATURE_SHAPES: Readonly<Record<Creature, () => PortraitShape[]>> = {
  wolf: () => [
    poly(
      [
        [-0.42, -0.2],
        [-0.3, -0.62],
        [-0.12, -0.3],
      ],
      inked('#8a8f99'),
    ),
    poly(
      [
        [0.42, -0.2],
        [0.3, -0.62],
        [0.12, -0.3],
      ],
      inked('#8a8f99'),
    ),
    ellipse(0, -0.05, 0.42, 0.38, inked('#9aa0aa')),
    ellipse(0, 0.2, 0.2, 0.18, inked('#d8d4cc')),
    circle(0, 0.1, 0.06, { fill: INK }),
    circle(-0.16, -0.12, 0.05, inked('#f2c14e')),
    circle(0.16, -0.12, 0.05, inked('#f2c14e')),
    line([-0.08, 0.3], [0.08, 0.3]),
  ],
  bat: () => [
    poly(
      [
        [-0.2, 0],
        [-0.8, -0.3],
        [-0.62, 0.05],
        [-0.72, 0.25],
        [-0.2, 0.18],
      ],
      inked('#4a3a5a'),
    ),
    poly(
      [
        [0.2, 0],
        [0.8, -0.3],
        [0.62, 0.05],
        [0.72, 0.25],
        [0.2, 0.18],
      ],
      inked('#4a3a5a'),
    ),
    poly(
      [
        [-0.2, -0.2],
        [-0.24, -0.5],
        [-0.06, -0.26],
      ],
      inked('#5a4a6a'),
    ),
    poly(
      [
        [0.2, -0.2],
        [0.24, -0.5],
        [0.06, -0.26],
      ],
      inked('#5a4a6a'),
    ),
    ellipse(0, 0.05, 0.24, 0.3, inked('#5a4a6a')),
    circle(-0.08, -0.04, 0.04, { fill: '#e2574c' }),
    circle(0.08, -0.04, 0.04, { fill: '#e2574c' }),
    poly(
      [
        [-0.05, 0.12],
        [-0.03, 0.18],
        [-0.01, 0.12],
      ],
      { fill: '#ffffff' },
    ),
    poly(
      [
        [0.01, 0.12],
        [0.03, 0.18],
        [0.05, 0.12],
      ],
      { fill: '#ffffff' },
    ),
  ],
  spider: () => [
    ...[-0.6, -0.3, 0, 0.3].flatMap((y) => [
      poly(
        [
          [-0.15, y * 0.4],
          [-0.55, y * 0.6 - 0.1],
          [-0.7, y * 0.6 + 0.2],
        ],
        { stroke: INK, width: 0.05 },
        false,
      ),
      poly(
        [
          [0.15, y * 0.4],
          [0.55, y * 0.6 - 0.1],
          [0.7, y * 0.6 + 0.2],
        ],
        { stroke: INK, width: 0.05 },
        false,
      ),
    ]),
    ellipse(0, 0.25, 0.3, 0.32, inked('#5a5048')),
    circle(0, -0.15, 0.2, inked('#6a6058')),
    ...[-0.08, -0.03, 0.03, 0.08].map((x) => circle(x, -0.2, 0.025, { fill: '#e2574c' })),
  ],
  skeleton: () => [
    circle(0, -0.12, 0.38, inked(BONE)),
    poly(
      [
        [-0.2, 0.15],
        [-0.18, 0.38],
        [0.18, 0.38],
        [0.2, 0.15],
      ],
      inked(BONE),
    ),
    ellipse(-0.14, -0.12, 0.1, 0.11, { fill: INK }),
    ellipse(0.14, -0.12, 0.1, 0.11, { fill: INK }),
    poly(
      [
        [-0.04, 0.08],
        [0.04, 0.08],
        [0, 0.0],
      ],
      { fill: INK },
    ),
    ...[-0.12, -0.04, 0.04, 0.12].map((x) => line([x, 0.22], [x, 0.36], INK, 0.02)),
  ],
  frog: () => [
    ellipse(0, 0.12, 0.56, 0.38, inked('#6aa84f')),
    circle(-0.26, -0.2, 0.14, inked('#6aa84f')),
    circle(0.26, -0.2, 0.14, inked('#6aa84f')),
    circle(-0.26, -0.2, 0.06, { fill: INK }),
    circle(0.26, -0.2, 0.06, { fill: INK }),
    poly(arc(0, 0.1, 0.34, 0.14, 10, 170), { stroke: INK, width: 0.035 }, false),
    ellipse(-0.18, 0.3, 0.08, 0.04, { fill: '#a8d08d', opacity: 0.7 }),
  ],
  snake: () => [
    ellipse(0, 0.42, 0.5, 0.18, inked('#3f8f6a')),
    ellipse(0, 0.2, 0.36, 0.14, inked('#4fa77a')),
    ellipse(0.02, -0.12, 0.24, 0.26, inked('#4fa77a')),
    circle(-0.08, -0.16, 0.04, inked('#f2c14e')),
    circle(0.1, -0.16, 0.04, inked('#f2c14e')),
    poly(
      [
        [0.02, 0.12],
        [0.02, 0.26],
        [-0.04, 0.32],
        [0.02, 0.28],
        [0.08, 0.32],
      ],
      { stroke: '#c0392b', width: 0.025 },
      false,
    ),
  ],
  goat: () => [
    poly(
      [
        [-0.14, -0.3],
        [-0.5, -0.62],
        [-0.3, -0.24],
      ],
      inked('#c9b48a'),
    ),
    poly(
      [
        [0.14, -0.3],
        [0.5, -0.62],
        [0.3, -0.24],
      ],
      inked('#c9b48a'),
    ),
    ellipse(-0.36, -0.12, 0.14, 0.06, inked('#e8e4da')),
    ellipse(0.36, -0.12, 0.14, 0.06, inked('#e8e4da')),
    ellipse(0, 0.0, 0.28, 0.42, inked('#e8e4da')),
    circle(-0.12, -0.12, 0.04, { fill: INK }),
    circle(0.12, -0.12, 0.04, { fill: INK }),
    poly(
      [
        [-0.06, 0.38],
        [0, 0.6],
        [0.06, 0.38],
      ],
      inked('#d8d0c0'),
    ),
  ],
  imp: () => [
    poly(
      [
        [-0.2, -0.3],
        [-0.36, -0.62],
        [-0.06, -0.36],
      ],
      inked('#5a1a1a'),
    ),
    poly(
      [
        [0.2, -0.3],
        [0.36, -0.62],
        [0.06, -0.36],
      ],
      inked('#5a1a1a'),
    ),
    circle(0, -0.04, 0.36, inked('#d9534f')),
    circle(-0.12, -0.1, 0.05, { fill: '#f2c14e' }),
    circle(0.12, -0.1, 0.05, { fill: '#f2c14e' }),
    poly(arc(0, 0.06, 0.18, 0.1, 10, 170), { stroke: INK, width: 0.035 }, false),
    poly(
      [
        [-0.06, 0.14],
        [-0.03, 0.2],
        [0, 0.14],
        [0.03, 0.2],
        [0.06, 0.14],
      ],
      { fill: '#ffffff' },
    ),
  ],
  wisp: () => [
    circle(0, 0, 0.48, { fill: '#8fd3ff', opacity: 0.35 }),
    circle(0, 0, 0.32, { fill: '#bfe9ff', opacity: 0.7 }),
    circle(0, 0, 0.18, inked('#ffffff')),
    circle(-0.06, -0.02, 0.03, { fill: '#2f6fb8' }),
    circle(0.06, -0.02, 0.03, { fill: '#2f6fb8' }),
  ],
  crystal: () => [
    poly(
      [
        [0, -0.62],
        [0.3, -0.18],
        [0.18, 0.5],
        [-0.18, 0.5],
        [-0.3, -0.18],
      ],
      inked('#7fc4ef'),
    ),
    poly(
      [
        [0, -0.62],
        [0.1, -0.12],
        [0, 0.5],
        [-0.1, -0.12],
      ],
      { fill: '#bfe9ff', opacity: 0.8 },
    ),
    poly(
      [
        [-0.3, -0.18],
        [0.3, -0.18],
      ],
      { stroke: INK, width: 0.025 },
      false,
    ),
    poly(
      [
        [-0.48, 0.1],
        [-0.32, -0.12],
        [-0.26, 0.42],
      ],
      inked('#5b9be6'),
    ),
    poly(
      [
        [0.48, 0.1],
        [0.32, -0.12],
        [0.26, 0.42],
      ],
      inked('#5b9be6'),
    ),
  ],
  beetle: () => [
    line([-0.1, -0.36], [-0.24, -0.62], INK, 0.03),
    line([0.1, -0.36], [0.24, -0.62], INK, 0.03),
    ellipse(0, -0.26, 0.18, 0.13, inked('#2f4f7f')),
    ellipse(0, 0.14, 0.38, 0.44, inked('#3a6fb8')),
    line([0, -0.28], [0, 0.56]),
    ellipse(-0.14, 0.02, 0.07, 0.12, { fill: '#bfe9ff', opacity: 0.6 }),
  ],
  eye: () => [
    ...[-0.5, -0.2, 0.2, 0.5].map((x) =>
      poly(
        [
          [x * 0.6, 0.3],
          [x, 0.66],
          [x * 0.8, 0.7],
        ],
        inked('#2f8f86'),
      ),
    ),
    ellipse(0, 0, 0.52, 0.42, inked('#e8f4f2')),
    circle(0, 0, 0.24, inked('#2f8f86')),
    ellipse(0, 0, 0.06, 0.18, { fill: INK }),
    ellipse(-0.08, -0.08, 0.05, 0.04, { fill: '#ffffff', opacity: 0.9 }),
  ],
};
