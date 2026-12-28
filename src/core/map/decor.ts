import { type DecorBed, isDecorBed } from '../home/bedroomRoles.ts';
import { type HomeRoom, isHomeRoom } from '../home/homeLevels.ts';
import type { BattleMap } from './battleMap.ts';

export const DECOR_LAYERS = ['floor', 'object', 'over'] as const;
export type DecorLayer = (typeof DECOR_LAYERS)[number];

export interface DecorPiece {
  readonly id: string;
  readonly piece: string;
  readonly centreX: number;
  readonly centreY: number;
  readonly angle: number;
  readonly scale: number;
  readonly flip: boolean;
  readonly layer: DecorLayer;
  readonly hue?: number;
  readonly home?: DecorHome;
  readonly bed?: DecorBed;
}

interface DecorHome {
  readonly room: HomeRoom;
  readonly from: number;
  readonly until?: number;
}

export const SMALLEST_DECOR_SCALE = 0.25;
export const LARGEST_DECOR_SCALE = 4;
export const MOST_DECOR = 1500;
const LONGEST_PIECE = 80;

const isNumberIn = (value: unknown, least: number, most: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= least && value <= most;

export function decorOf(map: BattleMap): readonly DecorPiece[] {
  return map.decor ?? [];
}

export function isDecorPiece(
  value: unknown,
  map?: Pick<BattleMap, 'width' | 'height'>,
): value is DecorPiece {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const piece = value as Record<string, unknown>;
  const width = map?.width ?? Number.MAX_SAFE_INTEGER;
  const height = map?.height ?? Number.MAX_SAFE_INTEGER;
  return (
    typeof piece.id === 'string' &&
    piece.id.length > 0 &&
    typeof piece.piece === 'string' &&
    /^[a-z0-9-]+$/.test(piece.piece) &&
    piece.piece.length <= LONGEST_PIECE &&
    isNumberIn(piece.centreX, -1, width + 1) &&
    isNumberIn(piece.centreY, -1, height + 1) &&
    isNumberIn(piece.angle, -360, 360) &&
    isNumberIn(piece.scale, SMALLEST_DECOR_SCALE, LARGEST_DECOR_SCALE) &&
    typeof piece.flip === 'boolean' &&
    DECOR_LAYERS.includes(piece.layer as DecorLayer) &&
    (piece.hue === undefined || isDecorHue(piece.hue)) &&
    (piece.home === undefined || isDecorHome(piece.home)) &&
    (piece.bed === undefined || isDecorBed(piece.bed))
  );
}

function isDecorHome(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const home = value as Record<string, unknown>;
  return (
    isHomeRoom(home.room) &&
    Number.isInteger(home.from) &&
    (home.until === undefined || Number.isInteger(home.until))
  );
}

export const HUE_STEP = 30;

function isDecorHue(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value > 0 &&
    value < 360 &&
    value % HUE_STEP === 0
  );
}

export function withHue(piece: DecorPiece, hue: number): DecorPiece {
  const { hue: _, ...plain } = piece;
  const turned = ((hue % 360) + 360) % 360;
  return isDecorHue(turned) ? { ...plain, hue: turned } : plain;
}

export function nextDecorId(map: BattleMap): string {
  const used = new Set(decorOf(map).map((each) => each.id));
  let index = used.size + 1;
  while (used.has(`decor_${index}`)) {
    index += 1;
  }
  return `decor_${index}`;
}

export function decorIdBase(map: BattleMap): number {
  return (
    decorOf(map).reduce(
      (most, each) => Math.max(most, Number(/^decor_(\d+)$/.exec(each.id)?.[1] ?? 0)),
      0,
    ) + 1
  );
}

export function withDecor(map: BattleMap, piece: DecorPiece): BattleMap {
  const others = decorOf(map).filter((each) => each.id !== piece.id);
  const at = decorOf(map).findIndex((each) => each.id === piece.id);
  const decor =
    at < 0 ? [...others, piece] : decorOf(map).map((each) => (each.id === piece.id ? piece : each));
  return { ...map, decor };
}

export function withoutDecor(map: BattleMap, id: string): BattleMap {
  return { ...map, decor: decorOf(map).filter((each) => each.id !== id) };
}

export function raisedDecor(map: BattleMap, id: string, up: boolean): BattleMap {
  const list = [...decorOf(map)];
  const at = list.findIndex((each) => each.id === id);
  const to = up ? at + 1 : at - 1;
  const piece = list[at];
  if (at < 0 || to < 0 || to >= list.length || !piece) {
    return map;
  }
  list.splice(at, 1);
  list.splice(to, 0, piece);
  return { ...map, decor: list };
}
