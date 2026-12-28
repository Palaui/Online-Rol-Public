import type { River } from './rivers.ts';
import { type ShoreLine, shoreLines } from './shoreLines.ts';
import { fillLight } from './sun.ts';
import {
  WORLD_CODES,
  WORLD_TERRAINS,
  type WorldMap,
  type WorldTerrain,
  worldTerrainAt,
} from './worldMap.ts';

export const RELIEF_PER_CELL = 20;
const RELIEF_VERSION = 13;
const OCTAVE_TURN = 0.73;
const ROWS_PER_STEP = 24;
const SURFACE_STEP = 2;
const FILL = fillLight();
export const LOWEST_HEIGHT = -0.6;
export const HEIGHT_RANGE = 3.6;

function heightByte(height: number): number {
  return (255 * (height - LOWEST_HEIGHT)) / HEIGHT_RANGE;
}

export interface WorldRelief {
  readonly digest: string;
  readonly width: number;
  readonly height: number;
  readonly under: Uint8ClampedArray;
  readonly surface: Uint8ClampedArray;
  readonly surfaceWidth: number;
  readonly surfaceHeight: number;
  readonly top: Uint8ClampedArray;
  readonly shores: readonly ShoreLine[];
}

const HEIGHTS: Readonly<Record<WorldTerrain, number>> = {
  sea: -0.35,
  lake: -0.1,
  swamp: 0.02,
  plains: 0.1,
  desert: 0.12,
  forest: 0.16,
  hills: 0.42,
  mountains: 1,
  snow: 1.1,
  fog: 0.1,
};

const VEILS: Partial<Record<WorldTerrain, readonly [number, number, number]>> = {
  plains: [0x9fb86a, 0xc8c67c, 0.68],
  hills: [0x9aa864, 0xb9b277, 0.66],
  forest: [0x4b6532, 0x5d7a3c, 0.72],
  swamp: [0x667345, 0x7d8a52, 0.7],
};
const LUSH = 0x6f9f4f;
const DRY = 0xcdbb72;
const BLOOM_PALE = 0xf1ead0;
const BLOOM_PINK = 0xd9a3b8;
const DEEP = 0x3f74a6;
const SHALLOW = 0x86bedd;
const WATER_EDGE = 0.47;
const SHORE_LINE = 0.49;

export function waveHash(x: number, y: number, salt: number): number {
  const seed = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return seed - Math.floor(seed);
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function valueNoise(x: number, y: number, salt: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smooth(x - x0);
  const ty = smooth(y - y0);
  const a = waveHash(x0, y0, salt);
  const b = waveHash(x0 + 1, y0, salt);
  const c = waveHash(x0, y0 + 1, salt);
  const d = waveHash(x0 + 1, y0 + 1, salt);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

const turns = new Map<number, readonly [number, number]>();

function turnOf(salt: number, octave: number): readonly [number, number] {
  const key = salt * 16 + octave;
  const known = turns.get(key);
  if (known) {
    return known;
  }
  const turn = OCTAVE_TURN * (octave + 1) + salt;
  const made = [Math.cos(turn), Math.sin(turn)] as const;
  turns.set(key, made);
  return made;
}

export function fractal(
  x: number,
  y: number,
  salt: number,
  octaves: number,
  ridged: boolean,
): number {
  let total = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let octave = 0; octave < octaves; octave += 1) {
    const [cos, sin] = turnOf(salt, octave);
    const value = valueNoise(
      (x * cos - y * sin) * frequency,
      (x * sin + y * cos) * frequency,
      salt + octave * 13,
    );
    total += amplitude * (ridged ? 1 - Math.abs(value * 2 - 1) : value);
    amplitude *= 0.5;
    frequency *= 2.03;
  }
  return total;
}

export function reliefDigest(world: WorldMap): string {
  const text = reliefKey(world);
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193) >>> 0;
  }
  return `${RELIEF_VERSION}.${RELIEF_PER_CELL}-${text.length.toString(36)}-${hash.toString(36)}`;
}

function reliefKey(world: WorldMap): string {
  const rivers = world.rivers.map((river) =>
    river.cells.map((cell) => `${cell.x},${cell.y}`).join(';'),
  );
  return `${world.width}x${world.height}|${world.tiles}|${rivers.join('|')}`;
}

function moistureOf(world: WorldMap, at: (x: number, y: number) => WorldTerrain): number[] {
  const size = world.width * world.height;
  const distance = new Array<number>(size).fill(Number.POSITIVE_INFINITY);
  const queue: number[] = [];
  const seed = (x: number, y: number) => {
    const index = y * world.width + x;
    if (distance[index] !== 0) {
      distance[index] = 0;
      queue.push(index);
    }
  };
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      if (at(x, y) === 'lake' || at(x, y) === 'swamp') {
        seed(x, y);
      }
    }
  }
  for (const river of world.rivers) {
    for (const cell of river.cells) {
      seed(cell.x, cell.y);
    }
  }
  for (let head = 0; head < queue.length; head += 1) {
    const index = queue[head] ?? 0;
    const x = index % world.width;
    const y = Math.floor(index / world.width);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx;
      const ny = y + dy;
      const next = ny * world.width + nx;
      if (
        nx >= 0 &&
        ny >= 0 &&
        nx < world.width &&
        ny < world.height &&
        (distance[next] ?? 0) > (distance[index] ?? 0) + 1
      ) {
        distance[next] = (distance[index] ?? 0) + 1;
        queue.push(next);
      }
    }
  }
  return distance.map((value) => Math.exp(-value / 1.6));
}

export class Terrain {
  readonly world: WorldMap;
  private readonly heights: number[];
  private readonly mountains: number[];
  private readonly water: number[];
  private readonly cores: number[];
  private readonly wet: number[];
  private readonly moisture: number[];
  private readonly kinds = new Map<WorldTerrain, number[]>();

  constructor(world: WorldMap) {
    this.world = world;
    const at = (x: number, y: number) =>
      worldTerrainAt(world, {
        x: clamp(x, 0, world.width - 1),
        y: clamp(y, 0, world.height - 1),
      }) ?? 'fog';
    const blur = (value: (x: number, y: number) => number, reach: number) =>
      Array.from({ length: world.width * world.height }, (_, index) => {
        const x = index % world.width;
        const y = Math.floor(index / world.width);
        let sum = 0;
        let count = 0;
        for (let dy = -reach; dy <= reach; dy += 1) {
          for (let dx = -reach; dx <= reach; dx += 1) {
            sum += value(x + dx, y + dy);
            count += 1;
          }
        }
        return sum / count;
      });
    for (const kind of WORLD_TERRAINS) {
      if (world.tiles.includes(WORLD_CODES[kind])) {
        this.kinds.set(
          kind,
          blur((x, y) => (at(x, y) === kind ? 1 : 0), 1),
        );
      }
    }
    const rocky = (x: number, y: number) =>
      at(x, y) === 'mountains' || at(x, y) === 'snow' ? 1 : 0;
    const wet = (x: number, y: number) => (at(x, y) === 'sea' || at(x, y) === 'lake' ? 1 : 0);
    this.heights = blur((x, y) => HEIGHTS[at(x, y)], 1);
    this.mountains = blur(rocky, 1);
    this.cores = blur(rocky, 3);
    this.water = blur(wet, 2);
    this.wet = blur(wet, 0);
    this.moisture = moistureOf(world, at);
  }

  private sample(values: readonly number[], x: number, y: number): number {
    const gx = clamp(x - 0.5, 0, this.world.width - 1);
    const gy = clamp(y - 0.5, 0, this.world.height - 1);
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const x1 = Math.min(this.world.width - 1, x0 + 1);
    const y1 = Math.min(this.world.height - 1, y0 + 1);
    const tx = gx - x0;
    const ty = gy - y0;
    const v = (cx: number, cy: number) => values[cy * this.world.width + cx] ?? 0;
    return mix(mix(v(x0, y0), v(x1, y0), tx), mix(v(x0, y1), v(x1, y1), tx), ty);
  }

  warp(x: number, y: number): { x: number; y: number } {
    return {
      x: x + (fractal(x * 0.6, y * 0.6, 21, 4, false) - 0.5) * 2.2,
      y: y + (fractal(x * 0.6, y * 0.6, 23, 4, false) - 0.5) * 2.2,
    };
  }

  private nudge(x: number, y: number): { x: number; y: number } {
    return {
      x: x + (fractal(x * 1.3, y * 1.3, 141, 3, false) - 0.5) * 0.9,
      y: y + (fractal(x * 1.3, y * 1.3, 143, 3, false) - 0.5) * 0.9,
    };
  }

  mountainAt(x: number, y: number): number {
    const at = this.nudge(x, y);
    return this.sample(this.mountains, at.x, at.y);
  }

  coreAt(x: number, y: number): number {
    const at = this.nudge(x, y);
    return this.sample(this.cores, at.x, at.y);
  }

  moistureAt(x: number, y: number): number {
    return this.sample(this.moisture, x, y);
  }

  depthAt(x: number, y: number): number {
    return this.sample(this.water, x, y);
  }

  lakeAt(x: number, y: number, warped: { x: number; y: number }): number {
    return (
      this.sample(this.wet, warped.x, warped.y) +
      (fractal(x * 2.2, y * 2.2, 47, 4, false) - 0.5) * 0.22
    );
  }

  fogAt(warped: { x: number; y: number }): number {
    const fog = this.kinds.get('fog');
    return fog ? this.sample(fog, warped.x, warped.y) : 0;
  }

  valleyAt(x: number, y: number): number {
    return smooth(clamp((fractal(x * 0.28, y * 0.28, 131, 3, true) - 0.42) / 0.4, 0, 1));
  }

  peakAt(x: number, y: number): number {
    const rock = smooth(clamp(this.mountainAt(x, y), 0, 1));
    if (rock <= 0.01) {
      return 0;
    }
    const core = smooth(clamp((this.coreAt(x, y) - 0.35) / 0.6, 0, 1));
    const valleys = this.valleyAt(x, y);
    const detail = fractal(x * 0.95, y * 0.95, 7, 5, true);
    return rock * (0.25 + core * 0.75) * (0.35 + 0.65 * valleys) * (0.7 + 0.45 * detail);
  }

  heightAt(x: number, y: number): number {
    const base = this.sample(this.heights, x, y);
    const rolling = (fractal(x * 0.55, y * 0.55, 3, 3, false) - 0.5) * 0.18;
    return base * 0.6 + rolling + this.peakAt(x, y) * 2.2;
  }

  terrainAtPoint(px: number, py: number, warped = this.warp(px, py)): WorldTerrain {
    let best: WorldTerrain = 'fog';
    let score = Number.NEGATIVE_INFINITY;
    for (const [kind, field] of this.kinds) {
      const base = this.sample(field, warped.x, warped.y);
      if (base < 0.02 && score > 0.3) {
        continue;
      }
      const salt = WORLD_TERRAINS.indexOf(kind);
      const value = base + (fractal(px * 2.4, py * 2.4, 40 + salt, 4, false) - 0.5) * 0.75;
      if (value > score) {
        score = value;
        best = kind;
      }
    }
    return best;
  }
}

interface RiverPoint {
  readonly x: number;
  readonly y: number;
}

export function riverPath(river: River): RiverPoint[] {
  let points: RiverPoint[] = river.cells.map((cell) => ({ x: cell.x + 0.5, y: cell.y + 0.5 }));
  for (let round = 0; round < 4; round += 1) {
    const next: RiverPoint[] = points.slice(0, 1);
    for (let index = 0; index < points.length - 1; index += 1) {
      const a = points[index];
      const b = points[index + 1];
      if (a && b) {
        next.push(
          { x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 },
          { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 },
        );
      }
    }
    const last = points.at(-1);
    points = last ? [...next, last] : next;
  }
  return points.map((point, index) => ({
    x: point.x + (valueNoise(index * 0.15, 0.3, 81) - 0.5) * 0.25,
    y: point.y + (valueNoise(index * 0.15, 0.7, 83) - 0.5) * 0.25,
  }));
}

function riverField(world: WorldMap, width: number, height: number): Float32Array {
  const field = new Float32Array(width * height);
  for (const river of world.rivers) {
    const path = riverPath(river);
    path.forEach((point, index) => {
      const share = index / Math.max(1, path.length - 1);
      const half = (0.05 + 0.07 * share) * (0.85 + 0.3 * valueNoise(index * 0.2, 1, 85));
      const reach = half * 2;
      const fromX = Math.max(0, Math.floor((point.x - reach) * RELIEF_PER_CELL));
      const toX = Math.min(width - 1, Math.ceil((point.x + reach) * RELIEF_PER_CELL));
      const fromY = Math.max(0, Math.floor((point.y - reach) * RELIEF_PER_CELL));
      const toY = Math.min(height - 1, Math.ceil((point.y + reach) * RELIEF_PER_CELL));
      for (let py = fromY; py <= toY; py += 1) {
        for (let px = fromX; px <= toX; px += 1) {
          const d = Math.hypot(
            (px + 0.5) / RELIEF_PER_CELL - point.x,
            (py + 0.5) / RELIEF_PER_CELL - point.y,
          );
          const value = SHORE_LINE + 0.18 * (1 - d / half);
          const at = py * width + px;
          if (value > (field[at] ?? 0)) {
            field[at] = value;
          }
        }
      }
    });
  }
  return field;
}

type Rgb = readonly [number, number, number];

function hex(colour: number): Rgb {
  return [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255];
}

function blendHex(a: number, b: number, t: number): Rgb {
  const [ar, ag, ab] = hex(a);
  const [br, bg, bb] = hex(b);
  return [mix(ar, br, t), mix(ag, bg, t), mix(ab, bb, t)];
}

class Paint {
  r = 0;
  g = 0;
  b = 0;
  a = 0;

  clear(): void {
    this.r = 0;
    this.g = 0;
    this.b = 0;
    this.a = 0;
  }

  over(colour: Rgb, alpha: number): void {
    const a = clamp(alpha, 0, 1);
    const out = a + this.a * (1 - a);
    if (out <= 0) {
      return;
    }
    const keep = this.a * (1 - a);
    this.r = (colour[0] * a + this.r * keep) / out;
    this.g = (colour[1] * a + this.g * keep) / out;
    this.b = (colour[2] * a + this.b * keep) / out;
    this.a = out;
  }

  put(data: Uint8ClampedArray, index: number): void {
    data[index] = this.r;
    data[index + 1] = this.g;
    data[index + 2] = this.b;
    data[index + 3] = this.a * 255;
  }
}

export function* reliefSteps(world: WorldMap): Generator<number, WorldRelief> {
  const terrain = new Terrain(world);
  const width = world.width * RELIEF_PER_CELL;
  const height = world.height * RELIEF_PER_CELL;
  const under = new Uint8ClampedArray(width * height * 4);
  const surfaceWidth = Math.ceil(width / SURFACE_STEP);
  const surfaceHeight = Math.ceil(height / SURFACE_STEP);
  const surface = new Uint8ClampedArray(surfaceWidth * surfaceHeight * 4);
  const surfaceAt = (px: number, py: number) =>
    px % SURFACE_STEP === 0 && py % SURFACE_STEP === 0
      ? ((py / SURFACE_STEP) * surfaceWidth + px / SURFACE_STEP) * 4
      : -1;
  const top = new Uint8ClampedArray(width * height * 4);
  const wetness = new Float32Array(width * height);
  const rivers = riverField(world, width, height);
  const step = 1 / RELIEF_PER_CELL;
  const heights = new Float32Array((width + 2) * (height + 2));
  for (let py = -1; py <= height; py += 1) {
    for (let px = -1; px <= width; px += 1) {
      heights[(py + 1) * (width + 2) + px + 1] = terrain.heightAt(
        (px + 0.5) * step,
        (py + 0.5) * step,
      );
    }
  }
  const heightAt = (px: number, py: number) => heights[(py + 1) * (width + 2) + px + 1] ?? 0;
  const paint = new Paint();
  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const x = (px + 0.5) * step;
      const y = (py + 0.5) * step;
      const index = (py * width + px) * 4;
      const warped = terrain.warp(x, y);
      const kind = terrain.terrainAtPoint(x, y, warped);
      const fog = smooth(clamp((terrain.fogAt(warped) - 0.3) / 0.4, 0, 1));
      const wet = Math.max(terrain.lakeAt(x, y, warped), rivers[py * width + px] ?? 0);
      wetness[py * width + px] = wet;
      const water = smooth(clamp((wet - WATER_EDGE) / 0.1, 0, 1));
      paint.clear();
      const veil = VEILS[kind];
      if (veil) {
        const patch = fractal(x * 0.9, y * 0.9, 97, 4, false);
        paint.over(blendHex(veil[0], veil[1], smooth(patch)), veil[2]);
        if (kind === 'plains' || kind === 'hills') {
          const moist = terrain.moistureAt(x, y);
          paint.over(hex(LUSH), moist * 0.55);
          const dryness = smooth(
            clamp((fractal(x * 0.22, y * 0.22, 101, 3, false) - 0.52) / 0.12, 0, 1),
          );
          paint.over(hex(DRY), dryness * (1 - moist) * 0.5);
          const bloom = smooth(
            clamp((fractal(x * 0.7, y * 0.7, 103, 3, false) - 0.66) / 0.06, 0, 1),
          );
          if (bloom > 0 && waveHash(px, py, 105) < 0.3) {
            paint.over(hex(waveHash(px, py, 107) < 0.5 ? BLOOM_PALE : BLOOM_PINK), bloom * 0.75);
          }
        }
      }
      if (water > 0) {
        const inner = smooth(clamp((wet - 0.5) / 0.4, 0, 1));
        const depth = Math.max(
          inner * 0.75,
          smooth(clamp(terrain.depthAt(x, y) * 1.3 - 0.2, 0, 1)),
        );
        const sea = blendHex(SHALLOW, DEEP, depth);
        const ripple = (fractal(x * 3, y * 3, 99, 3, false) - 0.5) * 10;
        paint.over([sea[0] + ripple, sea[1] + ripple, sea[2] + ripple * 0.8], water);
      }
      paint.put(under, index);
      paint.clear();
      const spot = surfaceAt(px, py);
      if (water >= 1) {
        if (spot >= 0) {
          surface.set([128, 128, heightByte(heightAt(px, py)), 0], spot);
        }
      } else {
        const dx = (heightAt(px + 1, py) - heightAt(px - 1, py)) / (2 * step);
        const dy = (heightAt(px, py + 1) - heightAt(px, py - 1)) / (2 * step);
        const rocky = terrain.mountainAt(x, y);
        const steep = 0.55 + 1.4 * smooth(clamp(rocky, 0, 1));
        const nx = -dx * steep;
        const ny = -dy * steep;
        const length = Math.hypot(nx, ny, 1);
        const lit = (nx * FILL.x + ny * FILL.y + FILL.z) / length;
        if (spot >= 0) {
          surface.set(
            [
              127.5 + (127.5 * nx) / length,
              127.5 + (127.5 * ny) / length,
              heightByte(heightAt(px, py)),
              255 * (1 - Math.max(water, fog)),
            ],
            spot,
          );
        }
        const rock = smooth(clamp((rocky - 0.3) / 0.45, 0, 1)) * (1 - water);
        if (rock > 0) {
          const peak = terrain.peakAt(x, y);
          const crest = fractal(x * 0.95, y * 0.95, 7, 5, true);
          const ragged = (fractal(x * 2.4, y * 2.4, 9, 4, false) - 0.5) * 0.1;
          const snow =
            smooth(clamp((peak + ragged - 0.42) / 0.1, 0, 1)) *
            smooth(clamp((crest - 0.68 + ragged) / 0.1, 0, 1));
          const tone = clamp(0.3 + 0.85 * (lit - 0.15), 0, 1);
          const patchy = (fractal(x * 2.2, y * 2.2, 113, 4, false) - 0.5) * 0.14;
          const valley = 1 - terrain.valleyAt(x, y);
          const foot = smooth(clamp((0.48 - rocky + patchy) / 0.08, 0, 1));
          const gully =
            smooth(clamp((valley - 0.78 + patchy) / 0.1, 0, 1)) *
            smooth(clamp((0.4 - peak) / 0.15, 0, 1));
          const wooded = Math.max(foot, gully) * (1 - snow);
          paint.over(
            [
              mix(mix(84, 178, tone), mix(196, 248, tone), snow),
              mix(mix(84, 172, tone), mix(206, 250, tone), snow),
              mix(mix(82, 160, tone), mix(222, 255, tone), snow),
            ],
            rock * 0.92,
          );
          paint.over(
            [mix(58, 108, tone), mix(76, 122, tone), mix(48, 74, tone)],
            rock * wooded * 0.85,
          );
        }
      }
      if (fog > 0) {
        const puff = fractal(x * 1.4, y * 1.4, 77, 4, false);
        const cream = mix(214, 246, puff);
        paint.over([cream, cream - 4, cream - 14], fog);
      }
      paint.put(top, index);
    }
    if (py % ROWS_PER_STEP === ROWS_PER_STEP - 1) {
      yield py / height;
    }
  }
  const shores = shoreLines(wetness, width, height, SHORE_LINE + 0.03, RELIEF_PER_CELL);
  return {
    digest: reliefDigest(world),
    width,
    height,
    under,
    surface,
    surfaceWidth,
    surfaceHeight,
    top,
    shores,
  };
}

export function worldRelief(world: WorldMap): WorldRelief {
  const steps = reliefSteps(world);
  for (;;) {
    const next = steps.next();
    if (next.done) {
      return next.value;
    }
  }
}
