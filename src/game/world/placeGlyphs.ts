import type { PlaceKind } from '../../core/world/places.ts';

interface GlyphPoint {
  readonly x: number;
  readonly y: number;
}

interface GlyphShape {
  readonly points: readonly GlyphPoint[];
  readonly fill: number;
  readonly outlined: boolean;
}

const WALL = 0xf3e6c8;
const ROOF = 0xbd5a3f;
const ROOF_DARK = 0x93432f;
const ROOF_BROWN = 0x9c6b3f;
const STONE = 0xcbc3b5;
const STONE_SHADE = 0xa9a092;
const MARBLE = 0xf2ede2;
const ROCK = 0x9f978a;
const ROCK_LIGHT = 0xc9c1b4;
const EARTH = 0x9a8874;
const EARTH_LIGHT = 0xc0b19c;
const DARK = 0x2b2622;
const WOOD = 0x86552a;
const WOOD_LIGHT = 0xad7841;
const CANVAS = 0xe2b65c;
const CANVAS_SHADE = 0xbd8d3a;
const FLAME = 0xee7d22;
const FLAME_CORE = 0xfcd34d;
const BANNER = 0xc23b2e;
const HAY = 0xe0c068;
const WATER = 0x4f86b5;
const WOOL = 0xf4f1e8;
const CRYSTAL = 0x5fb4ff;
const CRYSTAL_LIGHT = 0xbfe6ff;
const STONE_DARK = 0x4a5160;
const ARCH_STEPS = 8;

function shape(fill: number, points: readonly (readonly [number, number])[], outlined = true) {
  return { fill, outlined, points: points.map(([x, y]) => ({ x, y })) };
}

function rect(fill: number, x0: number, y0: number, x1: number, y1: number, outlined = true) {
  return shape(
    fill,
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    outlined,
  );
}

function arch(fill: number, centre: number, base: number, width: number, height: number) {
  const radius = width / 2;
  const spring = base - height + radius;
  const top = Array.from({ length: ARCH_STEPS + 1 }, (_, step) => {
    const angle = Math.PI + (step / ARCH_STEPS) * Math.PI;
    return [centre + Math.cos(angle) * radius, spring + Math.sin(angle) * radius] as const;
  });
  return shape(fill, [[centre - radius, base], ...top, [centre + radius, base]], false);
}

function bar(fill: number, from: GlyphPoint, to: GlyphPoint, thickness: number) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const nx = (-(to.y - from.y) / length) * (thickness / 2);
  const ny = ((to.x - from.x) / length) * (thickness / 2);
  return shape(fill, [
    [from.x + nx, from.y + ny],
    [to.x + nx, to.y + ny],
    [to.x - nx, to.y - ny],
    [from.x - nx, from.y - ny],
  ]);
}

function house(centre: number, base: number, width: number, height: number, roof: number) {
  const left = centre - width / 2;
  const right = centre + width / 2;
  const eaves = width * 0.12;
  return [
    rect(WALL, left, base - height, right, base),
    shape(roof, [
      [left - eaves, base - height + 0.02],
      [centre, base - height - width * 0.62],
      [right + eaves, base - height + 0.02],
    ]),
    rect(DARK, centre - width * 0.13, base - height * 0.55, centre + width * 0.13, base, false),
  ];
}

function merlons(
  fill: number,
  from: number,
  to: number,
  count: number,
  top: number,
  depth: number,
) {
  const step = (to - from) / (count * 2 - 1);
  return Array.from({ length: count }, (_, index) =>
    rect(fill, from + index * step * 2, top - depth, from + index * step * 2 + step, top),
  );
}

function village(): GlyphShape[] {
  return [
    rect(WALL, 0.02, -0.86, 0.2, -0.3),
    shape(ROOF_DARK, [
      [-0.02, -0.84],
      [0.11, -1.1],
      [0.24, -0.84],
    ]),
    arch(DARK, 0.11, -0.6, 0.07, 0.14),
    ...house(0.3, -0.18, 0.44, 0.3, ROOF_BROWN),
    ...house(-0.3, 0, 0.56, 0.4, ROOF),
    ...house(0.36, 0, 0.44, 0.31, ROOF_DARK),
  ];
}

function city(): GlyphShape[] {
  return [
    rect(STONE, -0.13, -1, 0.13, -0.3),
    shape(ROOF, [
      [-0.2, -0.98],
      [0, -1.32],
      [0.2, -0.98],
    ]),
    arch(DARK, 0, -0.66, 0.08, 0.16),
    ...house(-0.4, -0.3, 0.36, 0.2, ROOF),
    ...house(0.4, -0.3, 0.34, 0.19, ROOF_DARK),
    rect(STONE, -0.7, -0.34, 0.7, 0),
    ...merlons(STONE, -0.7, 0.7, 6, -0.34, 0.1),
    arch(DARK, 0, 0, 0.22, 0.26),
  ];
}

function castle(): GlyphShape[] {
  return [
    rect(STONE_SHADE, -0.38, -0.64, 0.38, 0),
    ...merlons(STONE_SHADE, -0.36, 0.36, 4, -0.64, 0.1),
    rect(STONE, -0.7, -0.88, -0.36, 0),
    ...merlons(STONE, -0.7, -0.36, 2, -0.88, 0.11),
    rect(STONE, 0.36, -0.88, 0.7, 0),
    ...merlons(STONE, 0.36, 0.7, 2, -0.88, 0.11),
    arch(DARK, 0, 0, 0.26, 0.36),
    arch(DARK, -0.53, -0.5, 0.08, 0.16),
    arch(DARK, 0.53, -0.5, 0.08, 0.16),
    rect(DARK, -0.54, -1.32, -0.51, -0.99, false),
    shape(BANNER, [
      [-0.51, -1.32],
      [-0.26, -1.24],
      [-0.51, -1.15],
    ]),
  ];
}

function mound(base: number, light: number, peak: number): GlyphShape[] {
  return [
    shape(base, [
      [-0.74, 0],
      [-0.6, -0.36 * peak],
      [-0.36, -0.66 * peak],
      [-0.06, -0.8 * peak],
      [0.24, -0.74 * peak],
      [0.52, -0.5 * peak],
      [0.68, -0.22 * peak],
      [0.74, 0],
    ]),
    shape(
      light,
      [
        [-0.58, -0.36 * peak],
        [-0.36, -0.64 * peak],
        [-0.07, -0.77 * peak],
        [-0.16, -0.5 * peak],
        [-0.42, -0.3 * peak],
      ],
      false,
    ),
  ];
}

function dungeon(): GlyphShape[] {
  return [
    ...mound(ROCK, ROCK_LIGHT, 1),
    { ...arch(STONE, 0, 0, 0.56, 0.62), outlined: true },
    arch(DARK, 0, 0, 0.36, 0.48),
    rect(STONE_SHADE, -0.36, -0.06, 0.36, 0),
  ];
}

function mine(): GlyphShape[] {
  return [
    ...mound(EARTH, EARTH_LIGHT, 0.85),
    rect(DARK, -0.2, -0.42, 0.2, 0, false),
    rect(WOOD, -0.29, -0.46, -0.19, 0),
    rect(WOOD, 0.19, -0.46, 0.29, 0),
    rect(WOOD_LIGHT, -0.36, -0.55, 0.36, -0.44),
    bar(WOOD_LIGHT, { x: 0.36, y: -0.36 }, { x: 0.66, y: -0.78 }, 0.06),
    shape(STONE_SHADE, [
      [0.44, -0.84],
      [0.58, -0.8],
      [0.72, -0.72],
      [0.82, -0.58],
      [0.72, -0.64],
      [0.58, -0.7],
      [0.46, -0.74],
    ]),
  ];
}

function ruins(): GlyphShape[] {
  return [
    rect(STONE_SHADE, -0.68, -0.1, 0.68, 0),
    shape(STONE, [
      [-0.6, -0.1],
      [-0.6, -0.58],
      [-0.46, -0.66],
      [-0.36, -0.48],
      [-0.2, -0.54],
      [-0.1, -0.32],
      [0.02, -0.1],
    ]),
    arch(DARK, -0.36, -0.1, 0.14, 0.26),
    rect(STONE, 0.24, -0.82, 0.38, -0.1),
    rect(STONE, 0.18, -0.9, 0.44, -0.82),
    shape(STONE, [
      [0.48, -0.1],
      [0.5, -0.24],
      [0.64, -0.26],
      [0.66, -0.1],
    ]),
  ];
}

function tower(): GlyphShape[] {
  return [
    shape(STONE, [
      [-0.23, 0],
      [-0.18, -0.9],
      [0.18, -0.9],
      [0.23, 0],
    ]),
    rect(STONE, -0.27, -1, 0.27, -0.88),
    ...merlons(STONE, -0.27, 0.27, 3, -1, 0.11),
    arch(DARK, 0, -0.5, 0.1, 0.2),
    arch(DARK, 0, 0, 0.16, 0.28),
  ];
}

function temple(): GlyphShape[] {
  return [
    rect(MARBLE, -0.68, -0.1, 0.68, 0),
    rect(MARBLE, -0.6, -0.2, 0.6, -0.1),
    ...[-0.42, -0.14, 0.14, 0.42].map((x) => rect(MARBLE, x - 0.06, -0.66, x + 0.06, -0.2)),
    rect(MARBLE, -0.62, -0.77, 0.62, -0.66),
    shape(MARBLE, [
      [-0.68, -0.77],
      [0, -1.04],
      [0.68, -0.77],
    ]),
  ];
}

function camp(): GlyphShape[] {
  return [
    rect(WOOD, -0.11, -0.9, -0.06, -0.74, false),
    shape(CANVAS, [
      [-0.62, 0],
      [-0.09, -0.8],
      [0.44, 0],
    ]),
    shape(
      CANVAS_SHADE,
      [
        [-0.09, -0.8],
        [0.44, 0],
        [0, 0],
      ],
      false,
    ),
    shape(DARK, [
      [-0.2, 0],
      [-0.09, -0.42],
      [0.02, 0],
    ]),
    bar(WOOD, { x: 0.5, y: 0.02 }, { x: 0.78, y: -0.06 }, 0.06),
    bar(WOOD, { x: 0.5, y: -0.06 }, { x: 0.78, y: 0.02 }, 0.06),
    shape(FLAME, [
      [0.53, -0.06],
      [0.56, -0.24],
      [0.61, -0.16],
      [0.65, -0.38],
      [0.71, -0.14],
      [0.75, -0.06],
    ]),
    shape(
      FLAME_CORE,
      [
        [0.59, -0.07],
        [0.62, -0.17],
        [0.65, -0.24],
        [0.69, -0.07],
      ],
      false,
    ),
  ];
}

function farm(): GlyphShape[] {
  return [
    ...house(-0.22, 0, 0.62, 0.4, ROOF),
    rect(WOOD_LIGHT, 0.14, -0.46, 0.66, 0),
    shape(ROOF_BROWN, [
      [0.08, -0.44],
      [0.4, -0.7],
      [0.72, -0.44],
    ]),
    arch(DARK, 0.4, 0, 0.2, 0.28),
    shape(HAY, [
      [-0.74, 0],
      [-0.72, -0.18],
      [-0.6, -0.3],
      [-0.48, -0.18],
      [-0.46, 0],
    ]),
  ];
}

function shrine(): GlyphShape[] {
  return [
    rect(STONE_SHADE, -0.3, -0.1, 0.3, 0),
    rect(STONE, -0.2, -0.72, 0.2, -0.1),
    shape(ROOF_DARK, [
      [-0.3, -0.7],
      [0, -0.96],
      [0.3, -0.7],
    ]),
    arch(DARK, 0, -0.26, 0.2, 0.32),
    rect(MARBLE, -0.03, -0.42, 0.03, -0.3, false),
    shape(
      FLAME_CORE,
      [
        [-0.03, -0.43],
        [0, -0.5],
        [0.03, -0.43],
      ],
      false,
    ),
    rect(FLAME, -0.42, -0.1, -0.36, -0.02, false),
    rect(FLAME, 0.36, -0.1, 0.42, -0.02, false),
  ];
}

function well(): GlyphShape[] {
  return [
    bar(WOOD, { x: -0.36, y: -0.2 }, { x: -0.36, y: -0.82 }, 0.07),
    bar(WOOD, { x: 0.36, y: -0.2 }, { x: 0.36, y: -0.82 }, 0.07),
    shape(ROOF_BROWN, [
      [-0.52, -0.78],
      [0, -1.04],
      [0.52, -0.78],
    ]),
    bar(WOOD_LIGHT, { x: -0.36, y: -0.62 }, { x: 0.36, y: -0.62 }, 0.05),
    rect(WOOD, -0.08, -0.6, 0.08, -0.44),
    rect(STONE, -0.5, -0.3, 0.5, 0),
    rect(STONE_SHADE, -0.5, -0.36, 0.5, -0.28),
    rect(WATER, -0.38, -0.36, 0.38, -0.3, false),
  ];
}

function sheep(x: number, y: number): GlyphShape[] {
  return [
    shape(WOOL, [
      [x - 0.16, y],
      [x - 0.18, y - 0.12],
      [x - 0.08, y - 0.2],
      [x + 0.08, y - 0.2],
      [x + 0.18, y - 0.12],
      [x + 0.16, y],
    ]),
    rect(DARK, x + 0.14, y - 0.16, x + 0.24, y - 0.06, false),
  ];
}

function fold(): GlyphShape[] {
  return [
    ...[-0.62, -0.31, 0, 0.31, 0.62].map((x) => rect(WOOD, x - 0.03, -0.36, x + 0.03, 0)),
    bar(WOOD_LIGHT, { x: -0.64, y: -0.28 }, { x: 0.64, y: -0.28 }, 0.05),
    bar(WOOD_LIGHT, { x: -0.64, y: -0.12 }, { x: 0.64, y: -0.12 }, 0.05),
    ...sheep(-0.2, -0.42),
    ...sheep(0.22, -0.5),
    bar(WOOD, { x: 0.58, y: -0.36 }, { x: 0.58, y: -0.92 }, 0.05),
    bar(WOOD, { x: 0.58, y: -0.92 }, { x: 0.46, y: -0.86 }, 0.05),
  ];
}

function anchor(): GlyphShape[] {
  return [
    rect(STONE_SHADE, -0.34, -0.1, 0.34, 0),
    shape(STONE_DARK, [
      [-0.2, -0.1],
      [-0.24, -0.62],
      [-0.1, -0.92],
      [0.1, -0.92],
      [0.24, -0.62],
      [0.2, -0.1],
    ]),
    shape(CRYSTAL, [
      [0, -0.78],
      [-0.1, -0.52],
      [0, -0.26],
      [0.1, -0.52],
    ]),
    shape(
      CRYSTAL_LIGHT,
      [
        [-0.02, -0.66],
        [-0.05, -0.52],
        [-0.01, -0.5],
      ],
      false,
    ),
    shape(CRYSTAL, [
      [-0.42, -0.1],
      [-0.36, -0.3],
      [-0.3, -0.1],
    ]),
    shape(CRYSTAL, [
      [0.3, -0.1],
      [0.37, -0.36],
      [0.44, -0.1],
    ]),
  ];
}

const GLYPHS: Readonly<Record<PlaceKind, () => GlyphShape[]>> = {
  city,
  village,
  castle,
  dungeon,
  mine,
  ruins,
  tower,
  temple,
  camp,
  farm,
  shrine,
  well,
  fold,
  anchor,
};

export function placeGlyph(kind: PlaceKind): GlyphShape[] {
  return GLYPHS[kind]();
}
