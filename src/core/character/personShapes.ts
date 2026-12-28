import { CLOTHES, HAIR_COLOURS, type PersonFace, SKINS } from './portrait.ts';
import {
  arc,
  BONE,
  circle,
  ellipse,
  GHOST_GLOW,
  GHOST_WHITE,
  GOLD,
  INK,
  inked,
  line,
  MERCHANT_BAND,
  MERCHANT_FELT,
  poly,
  STEEL,
  shade,
  WOLF_AMBER,
  WOLF_DARK,
  WOLF_FUR,
  WOLF_PALE,
} from './portraitPaint.ts';
import type { PortraitShape } from './portraitShapes.ts';

const HEAD_Y = -0.1;

const HEAD_R = 0.32;

function hairBack(face: PersonFace, hair: string): PortraitShape[] {
  switch (face.hair) {
    case 'long':
      return [
        poly(
          [
            [-0.36, -0.2],
            [-0.44, 0.48],
            [0.44, 0.48],
            [0.36, -0.2],
          ],
          inked(hair),
        ),
      ];
    case 'wavy':
      return [
        poly(
          [
            [-0.36, -0.2],
            [-0.42, 0.2],
            [-0.3, 0.3],
            [0.3, 0.3],
            [0.42, 0.2],
            [0.36, -0.2],
          ],
          inked(hair),
        ),
      ];
    case 'braids':
      return [
        poly(
          [
            [-0.38, -0.05],
            [-0.4, 0.58],
            [-0.28, 0.58],
            [-0.26, -0.05],
          ],
          inked(hair),
        ),
        poly(
          [
            [0.26, -0.05],
            [0.28, 0.58],
            [0.4, 0.58],
            [0.38, -0.05],
          ],
          inked(hair),
        ),
      ];
    case 'ponytail':
      return [ellipse(0.36, 0.08, 0.1, 0.26, inked(hair))];
    case 'bun':
      return [circle(0, -0.46, 0.13, inked(hair))];
    default:
      return [];
  }
}

function ears(face: PersonFace, skin: string): PortraitShape[] {
  if (face.ears === 'pointy') {
    return [
      poly(
        [
          [-0.28, -0.16],
          [-0.5, -0.32],
          [-0.3, 0],
        ],
        inked(skin),
      ),
      poly(
        [
          [0.28, -0.16],
          [0.5, -0.32],
          [0.3, 0],
        ],
        inked(skin),
      ),
    ];
  }
  return [
    circle(-0.31, HEAD_Y + 0.02, 0.07, inked(skin)),
    circle(0.31, HEAD_Y + 0.02, 0.07, inked(skin)),
  ];
}

function beard(face: PersonFace, hair: string): PortraitShape[] {
  switch (face.beard) {
    case 'stubble':
      return [ellipse(0, 0.08, 0.22, 0.11, { fill: hair, opacity: 0.35 })];
    case 'short':
      return [
        poly(
          [
            [-0.3, -0.06],
            [-0.24, 0.14],
            [0, 0.25],
            [0.24, 0.14],
            [0.3, -0.06],
            [0.18, 0.04],
            [0, 0.11],
            [-0.18, 0.04],
          ],
          inked(hair),
        ),
      ];
    case 'long':
      return [
        poly(
          [
            [-0.3, -0.06],
            [-0.26, 0.24],
            [0, 0.46],
            [0.26, 0.24],
            [0.3, -0.06],
            [0.18, 0.04],
            [0, 0.11],
            [-0.18, 0.04],
          ],
          inked(hair),
        ),
      ];
    case 'braided':
      return [
        poly(
          [
            [-0.3, -0.06],
            [-0.2, 0.18],
            [0, 0.24],
            [0.2, 0.18],
            [0.3, -0.06],
            [0.18, 0.04],
            [0, 0.11],
            [-0.18, 0.04],
          ],
          inked(hair),
        ),
        poly(
          [
            [-0.05, 0.2],
            [-0.04, 0.48],
            [0.04, 0.48],
            [0.05, 0.2],
          ],
          inked(hair),
        ),
        ellipse(0, 0.36, 0.06, 0.025, { fill: GOLD }),
      ];
    case 'moustache':
      return [
        ellipse(-0.08, 0.04, 0.09, 0.035, inked(hair)),
        ellipse(0.08, 0.04, 0.09, 0.035, inked(hair)),
      ];
    case 'goatee':
      return [ellipse(0, 0.17, 0.07, 0.08, inked(hair))];
    default:
      return [];
  }
}

function hairFront(face: PersonFace, hair: string): PortraitShape[] {
  const cap = poly(arc(0, HEAD_Y, HEAD_R + 0.03, HEAD_R + 0.04, 190, 350), inked(hair));
  switch (face.hair) {
    case 'bald':
      return [ellipse(-0.1, HEAD_Y - 0.18, 0.08, 0.04, { fill: '#ffffff', opacity: 0.35 })];
    case 'curly':
      return [180, 205, 230, 255, 280, 305, 330, 355].map((angle) => {
        const turn = (angle * Math.PI) / 180;
        return circle(Math.cos(turn) * 0.3, HEAD_Y + Math.sin(turn) * 0.3, 0.1, inked(hair));
      });
    case 'mohawk':
      return [ellipse(0, HEAD_Y - 0.32, 0.07, 0.16, inked(hair))];
    case 'spiky':
      return [
        cap,
        ...[-0.24, -0.08, 0.08, 0.24].map((x) =>
          poly(
            [
              [x - 0.08, HEAD_Y - 0.26],
              [x, HEAD_Y - 0.48],
              [x + 0.08, HEAD_Y - 0.26],
            ],
            inked(hair),
          ),
        ),
      ];
    default:
      return [cap];
  }
}

function marks(face: PersonFace): PortraitShape[] {
  switch (face.mark) {
    case 'scar':
      return [
        line([0.04, -0.27], [0.2, 0.0], '#8a3a32', 0.03),
        line([0.08, -0.18], [0.15, -0.2], '#8a3a32', 0.02),
      ];
    case 'eyepatch':
      return [line([-0.32, -0.2], [0.3, -0.02]), circle(-0.11, HEAD_Y, 0.065, { fill: INK })];
    case 'freckles':
      return [
        [-0.17, -0.02],
        [-0.12, 0.0],
        [-0.2, 0.02],
        [0.17, -0.02],
        [0.12, 0.0],
        [0.2, 0.02],
      ].map(([x, y]) => circle(x ?? 0, y ?? 0, 0.012, { fill: '#9a5a3a' }));
    case 'warpaint':
      return [
        poly(
          [
            [-0.22, -0.04],
            [-0.04, -0.04],
            [-0.06, 0.0],
            [-0.22, 0.0],
          ],
          { fill: '#c0392b' },
        ),
        poly(
          [
            [0.04, -0.04],
            [0.22, -0.04],
            [0.22, 0.0],
            [0.06, 0.0],
          ],
          { fill: '#c0392b' },
        ),
      ];
    case 'tattoo':
      return [poly(arc(0.17, 0.02, 0.05, 0.05, 0, 300), { stroke: '#3a6fb8', width: 0.02 }, false)];
    case 'glasses':
      return [
        circle(-0.11, HEAD_Y, 0.065, { stroke: INK, width: 0.02 }),
        circle(0.11, HEAD_Y, 0.065, { stroke: INK, width: 0.02 }),
        line([-0.045, HEAD_Y], [0.045, HEAD_Y], INK, 0.02),
      ];
    case 'ghostEyes':
      return [-0.11, 0.11].flatMap((x) => [
        circle(x, HEAD_Y, 0.08, { fill: GHOST_GLOW, opacity: 0.55 }),
        circle(x, HEAD_Y, 0.045, inked(GHOST_WHITE)),
      ]);
    case 'wolfEyes':
      return [-0.11, 0.11].flatMap((x) => [
        circle(x, HEAD_Y, 0.05, inked(WOLF_AMBER)),
        ellipse(x, HEAD_Y, 0.014, 0.04, { fill: INK }),
      ]);
    default:
      return [];
  }
}

function headwear(face: PersonFace, clothes: string): PortraitShape[] {
  switch (face.headwear) {
    case 'hood':
      return [
        poly(
          arc(0, HEAD_Y + 0.02, HEAD_R + 0.1, HEAD_R + 0.12, 170, 370),
          inked(shade(clothes, -0.2)),
        ),
      ];
    case 'cap':
      return [
        poly(arc(0, HEAD_Y - 0.08, HEAD_R + 0.02, 0.22, 180, 360), inked(clothes)),
        ellipse(0.1, HEAD_Y - 0.08, 0.3, 0.05, inked(shade(clothes, -0.25))),
      ];
    case 'helmet':
      return [
        poly(arc(0, HEAD_Y - 0.04, HEAD_R + 0.05, HEAD_R + 0.04, 180, 360), inked(STEEL)),
        poly(
          [
            [-0.03, HEAD_Y - 0.06],
            [0.03, HEAD_Y - 0.06],
            [0.03, HEAD_Y + 0.12],
            [-0.03, HEAD_Y + 0.12],
          ],
          inked(STEEL),
        ),
      ];
    case 'wizard':
      return [
        poly(
          [
            [-0.34, HEAD_Y - 0.2],
            [0.34, HEAD_Y - 0.2],
            [0.12, -0.92],
          ],
          inked(clothes),
        ),
        ellipse(0, HEAD_Y - 0.2, 0.44, 0.07, inked(shade(clothes, -0.2))),
      ];
    case 'crown':
      return [
        poly(
          [
            [-0.26, HEAD_Y - 0.22],
            [-0.26, HEAD_Y - 0.42],
            [-0.13, HEAD_Y - 0.3],
            [0, HEAD_Y - 0.46],
            [0.13, HEAD_Y - 0.3],
            [0.26, HEAD_Y - 0.42],
            [0.26, HEAD_Y - 0.22],
          ],
          inked(GOLD),
        ),
      ];
    case 'bandana':
      return [
        poly(arc(0, HEAD_Y - 0.02, HEAD_R + 0.03, HEAD_R + 0.02, 185, 355), inked(clothes)),
        poly(
          [
            [0.3, HEAD_Y - 0.08],
            [0.46, HEAD_Y + 0.02],
            [0.4, HEAD_Y - 0.14],
          ],
          inked(clothes),
        ),
      ];
    case 'circlet':
      return [
        poly(
          arc(0, HEAD_Y - 0.02, HEAD_R + 0.01, 0.12, 190, 350),
          { stroke: GOLD, width: 0.04 },
          false,
        ),
        circle(0, HEAD_Y - 0.15, 0.04, inked('#5bc0de')),
      ];
    case 'horns':
      return [
        poly(
          [
            [-0.2, HEAD_Y - 0.24],
            [-0.42, HEAD_Y - 0.5],
            [-0.12, HEAD_Y - 0.3],
          ],
          inked(BONE),
        ),
        poly(
          [
            [0.2, HEAD_Y - 0.24],
            [0.42, HEAD_Y - 0.5],
            [0.12, HEAD_Y - 0.3],
          ],
          inked(BONE),
        ),
      ];
    case 'beret':
      return [
        ellipse(-0.06, HEAD_Y - 0.2, 0.36, 0.13, inked(clothes)),
        ellipse(-0.06, HEAD_Y - 0.14, 0.3, 0.05, inked(shade(clothes, -0.25))),
        circle(0.16, HEAD_Y - 0.24, 0.05, inked(GUILD_GOLD)),
      ];
    case 'wolfHood':
      return [
        poly(arc(0, HEAD_Y - 0.1, HEAD_R + 0.1, HEAD_R + 0.14, 192, 348), inked(WOLF_FUR)),
        ...[-1, 1].map((side) =>
          poly(
            [
              [side * 0.34, HEAD_Y - 0.26],
              [side * 0.3, HEAD_Y - 0.6],
              [side * 0.1, HEAD_Y - 0.38],
            ],
            inked(WOLF_DARK),
          ),
        ),
        ellipse(0, HEAD_Y - 0.38, 0.17, 0.1, inked(WOLF_PALE)),
        circle(0, HEAD_Y - 0.33, 0.035, { fill: INK }),
      ];
    case 'merchantHat':
      return [
        ellipse(0, HEAD_Y - 0.16, 0.54, 0.1, inked(shade(MERCHANT_FELT, -0.15))),
        poly(arc(0, HEAD_Y - 0.17, 0.28, 0.3, 180, 360), inked(MERCHANT_FELT)),
        poly(
          [
            [-0.28, HEAD_Y - 0.2],
            [0.28, HEAD_Y - 0.2],
            [0.27, HEAD_Y - 0.27],
            [-0.27, HEAD_Y - 0.27],
          ],
          { fill: MERCHANT_BAND },
        ),
        circle(0.16, HEAD_Y - 0.235, 0.04, inked(GOLD)),
      ];
    case 'feather':
      return [
        poly(arc(0, HEAD_Y - 0.1, HEAD_R, 0.2, 180, 360), inked(clothes)),
        ellipse(0, HEAD_Y - 0.1, 0.46, 0.07, inked(shade(clothes, -0.25))),
        poly(
          [
            [0.18, HEAD_Y - 0.22],
            [0.42, HEAD_Y - 0.62],
            [0.3, HEAD_Y - 0.2],
          ],
          inked('#f4ede0'),
        ),
      ];
    default:
      return [];
  }
}

const GUILD_GOLD = '#d9b85c';

function tabard(): PortraitShape[] {
  return [
    poly(
      [
        [-0.07, 0.3],
        [0.07, 0.3],
        [0.07, 0.94],
        [-0.07, 0.94],
      ],
      { fill: GUILD_GOLD },
    ),
    circle(0, 0.62, 0.09, inked(GUILD_GOLD)),
    circle(0, 0.62, 0.04, { fill: CLOTHES.guild }),
  ];
}

export function person(face: PersonFace): PortraitShape[] {
  const skin = SKINS[face.skin];
  const hair = HAIR_COLOURS[face.hair === 'bald' ? 'brown' : face.hairColour];
  const clothes = CLOTHES[face.clothes];
  const hooded = face.headwear === 'hood' || face.headwear === 'wolfHood';
  const hoodBack = face.headwear === 'wolfHood' ? WOLF_DARK : shade(clothes, -0.2);
  return [
    ...(hooded ? [ellipse(0, HEAD_Y + 0.06, 0.44, 0.48, inked(hoodBack))] : hairBack(face, hair)),
    ellipse(0, 0.6, 0.58, 0.34, inked(clothes)),
    ...(face.clothes === 'guild' ? tabard() : []),
    poly(
      [
        [-0.12, 0.3],
        [0, 0.44],
        [0.12, 0.3],
      ],
      { fill: shade(clothes, -0.25) },
    ),
    poly(
      [
        [-0.09, 0.14],
        [-0.09, 0.32],
        [0.09, 0.32],
        [0.09, 0.14],
      ],
      { fill: skin },
    ),
    ...(hooded ? [] : ears(face, skin)),
    circle(0, HEAD_Y, HEAD_R, inked(skin)),
    circle(-0.11, HEAD_Y, 0.035, { fill: INK }),
    circle(0.11, HEAD_Y, 0.035, { fill: INK }),
    line([-0.06, 0.07], [0.06, 0.07], INK, 0.025),
    ...beard(face, hair),
    ...marks(face),
    ...(hooded ? [] : hairFront(face, hair)),
    ...headwear(face, clothes),
  ];
}
