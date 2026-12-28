import type Phaser from 'phaser';
import type { BattleMap, MapStyle } from '../../core/map/battleMap.ts';
import { sunlightAt } from '../../core/world/sun.ts';

const OUTDOORS: readonly MapStyle[] = [
  'plains',
  'forest',
  'rocks',
  'desert',
  'snow',
  'swamp',
  'town',
];
const NIGHT_COLOUR = 0x0a1030;
const DARKEST = 0.5;
const BORDER_SPANS = 2;

export function paintNight(
  graphics: Phaser.GameObjects.Graphics,
  map: BattleMap,
  layout: { readonly left: number; readonly top: number; readonly size: number },
  time: number,
): void {
  graphics.clear();
  const dark = OUTDOORS.includes(map.style) ? sunlightAt(time).night * DARKEST : 0;
  if (dark <= 0) {
    return;
  }
  graphics.fillStyle(NIGHT_COLOUR, dark);
  const width = map.width * layout.size;
  const height = map.height * layout.size;
  graphics.fillRect(
    layout.left - width * BORDER_SPANS,
    layout.top - height * BORDER_SPANS,
    width * (1 + 2 * BORDER_SPANS),
    height * (1 + 2 * BORDER_SPANS),
  );
}
