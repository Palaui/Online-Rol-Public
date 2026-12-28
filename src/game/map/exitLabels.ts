import { text } from '../../content/text/texts.ts';
import type { BattleMap, MapExit } from '../../core/map/battleMap.ts';

const BELOW_SHARE = 0.86;
const ABOVE_SHARE = -0.45;

export function exitLabelRow(exit: MapExit): number {
  return exit.tile.y + (exit.tile.y === 0 ? BELOW_SHARE : ABOVE_SHARE);
}

export function exitLabel(maps: Readonly<Record<string, BattleMap>>, exit: MapExit): string | null {
  if (exit.vein) {
    return null;
  }
  if (exit.to === null) {
    return text('exit_label_out');
  }
  const name = maps[exit.to]?.name;
  return name ? text('exit_label_to', { name }) : null;
}
