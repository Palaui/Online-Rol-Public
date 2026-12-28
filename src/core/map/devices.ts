import type { Tile } from './battleMap.ts';
import { chebyshev } from './battleMap.ts';

const DEVICE_KINDS = ['brazier', 'candle', 'bell', 'crystal'] as const;
const BREAKABLE: readonly DeviceKind[] = ['bell', 'crystal'];
type DeviceKind = (typeof DEVICE_KINDS)[number];

export interface MapDevice {
  readonly id: string;
  readonly kind: DeviceKind;
  readonly tile: Tile;
  readonly lit: boolean;
}

export type WrittenDevice = Omit<MapDevice, 'id'>;

const MOST_DEVICES = 8;
const DEVICE_REACH = 1;

function isDeviceKind(value: unknown): value is DeviceKind {
  return DEVICE_KINDS.includes(value as DeviceKind);
}

export function isWrittenDevice(value: unknown): value is WrittenDevice {
  const { kind, tile, lit } = (value ?? {}) as Record<string, unknown>;
  const spot = (tile ?? {}) as Record<string, unknown>;
  return (
    isDeviceKind(kind) &&
    Number.isInteger(spot.x) &&
    Number.isInteger(spot.y) &&
    typeof lit === 'boolean'
  );
}

export function devicesFrom(written: readonly WrittenDevice[]): MapDevice[] {
  return written.slice(0, MOST_DEVICES).map((device, index) => ({
    id: `device_${index + 1}`,
    kind: device.kind,
    tile: { x: device.tile.x, y: device.tile.y },
    lit: device.lit,
  }));
}

export function deviceBeside(from: Tile, device: MapDevice): boolean {
  return chebyshev(from, device.tile) <= DEVICE_REACH;
}

export function deviceShows(device: MapDevice, used: boolean): 'lit' | 'dark' | 'broken' {
  if (BREAKABLE.includes(device.kind)) {
    return used ? 'broken' : 'lit';
  }
  return device.lit !== used ? 'lit' : 'dark';
}
