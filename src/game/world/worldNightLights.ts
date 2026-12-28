import { waveHash } from '../../core/world/worldRelief.ts';
import type { Glow } from './WorldSun.ts';
import type { Site, SiteKind } from './worldPaintShared.ts';

const WINDOW = 0xffc46b;

const FIRE = 0xff8a3a;

const CANDLE = 0xffe2a0;

const LIGHTS: Partial<Record<SiteKind, { readonly count: number; readonly reach: number }>> = {
  city: { count: 11, reach: 0.42 },
  village: { count: 7, reach: 0.32 },
  castle: { count: 5, reach: 0.22 },
  farm: { count: 2, reach: 0.12 },
  temple: { count: 3, reach: 0.16 },
  tower: { count: 2, reach: 0.1 },
};

const FIRES: readonly SiteKind[] = ['camp'];

const CANDLES: readonly SiteKind[] = ['shrine'];

const VEIN_GLOW = 0x6fc4ff;

export function nightLights(place: Site, cell: number): Glow[] {
  const cx = (place.tile.x + 0.5) * cell;
  const cy = (place.tile.y + 0.5) * cell;
  const salt = place.tile.x * 37 + place.tile.y * 11;
  if (FIRES.includes(place.kind)) {
    return [
      { x: cx + cell * 0.08, y: cy + cell * 0.06, size: cell * 0.34, colour: FIRE, strength: 0.9 },
    ];
  }
  if (place.kind === 'anchor') {
    return [{ x: cx, y: cy, size: cell * 0.3, colour: VEIN_GLOW, strength: 0.9 }];
  }
  if (CANDLES.includes(place.kind)) {
    return [{ x: cx, y: cy, size: cell * 0.16, colour: CANDLE, strength: 0.7 }];
  }
  const lights = LIGHTS[place.kind];
  if (!lights) {
    return [];
  }
  return Array.from({ length: lights.count }, (_, index) => {
    const turn = waveHash(index, salt, 171) * Math.PI * 2;
    const reach = lights.reach * Math.sqrt(waveHash(index, salt, 172)) * cell;
    return {
      x: cx + Math.cos(turn) * reach,
      y: cy + Math.sin(turn) * reach * 0.8,
      size: cell * (0.09 + waveHash(index, salt, 173) * 0.07),
      colour: WINDOW,
      strength: 0.45 + waveHash(index, salt, 174) * 0.55,
    };
  });
}
