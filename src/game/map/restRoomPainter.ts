import type Phaser from 'phaser';
import type { RestRoom } from '../../core/map/battleMap.ts';
import type { TileLayout } from './terrainPainter.ts';

const WARM = 0xffb347;
const FLAME = 0xffd27a;
const EMBER = 0xe0662a;
const LOG = 0x6b4a2b;
const FRAME_ALPHA = 0.75;
const FLOOR_ALPHA = 0.1;

interface RestRoomMark {
  readonly frame: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly fire: { readonly x: number; readonly y: number };
  readonly label: { readonly x: number; readonly y: number };
}

export function restRoomMark(rest: RestRoom, layout: TileLayout): RestRoomMark {
  const { size, left, top } = layout;
  const x = left + rest.x * size;
  const y = top + rest.y * size;
  const width = rest.width * size;
  const height = rest.height * size;
  return {
    frame: { x, y, width, height },
    fire: { x: x + width / 2, y: y + height / 2 },
    label: { x: x + width / 2, y: y + height - size * 0.3 },
  };
}

export function paintRestRoom(
  graphics: Phaser.GameObjects.Graphics,
  rest: RestRoom,
  layout: TileLayout,
): void {
  const { frame, fire } = restRoomMark(rest, layout);
  const unit = layout.size / 20;
  const inset = layout.size * 0.08;
  graphics.fillStyle(WARM, FLOOR_ALPHA);
  graphics.fillRoundedRect(
    frame.x + inset,
    frame.y + inset,
    frame.width - inset * 2,
    frame.height - inset * 2,
    unit * 4,
  );
  graphics.lineStyle(Math.max(2, unit * 1.2), WARM, FRAME_ALPHA);
  graphics.strokeRoundedRect(
    frame.x + inset,
    frame.y + inset,
    frame.width - inset * 2,
    frame.height - inset * 2,
    unit * 4,
  );
  graphics.fillStyle(LOG, 1);
  graphics.fillRect(fire.x - unit * 6, fire.y + unit * 3, unit * 12, unit * 2.5);
  graphics.fillStyle(EMBER, 1);
  graphics.fillTriangle(
    fire.x - unit * 5,
    fire.y + unit * 3,
    fire.x + unit * 5,
    fire.y + unit * 3,
    fire.x,
    fire.y - unit * 8,
  );
  graphics.fillStyle(FLAME, 1);
  graphics.fillTriangle(
    fire.x - unit * 2.5,
    fire.y + unit * 3,
    fire.x + unit * 2.5,
    fire.y + unit * 3,
    fire.x,
    fire.y - unit * 3,
  );
}
