import type Phaser from 'phaser';
import { lookOf, portraitOf } from '../../core/character/look.ts';
import { bedroomPlates } from '../../core/home/bedrooms.ts';
import type { BattleMap } from '../../core/map/battleMap.ts';
import type { GameState } from '../../core/state/gameState.ts';
import { type NameLabels, shortName } from './nameLabels.ts';
import { paintPersonToken } from './personToken.ts';
import type { TileLayout } from './terrainPainter.ts';

const PLATE_RING = 0x8a5f36;
const PLATE_SHARE = 0.62;

export function paintBedroomPlates(
  graphics: Phaser.GameObjects.Graphics,
  names: NameLabels,
  state: GameState,
  map: BattleMap,
  layout: TileLayout,
  named: boolean,
): void {
  const { size, left, top } = layout;
  for (const plate of bedroomPlates(state, map)) {
    const character = state.characters[plate.character];
    const portrait = character ? portraitOf(lookOf(character), character.name, false) : null;
    const small = size * PLATE_SHARE;
    const px = left + (plate.tile.x + 0.5) * size - small / 2;
    const py = top + (plate.tile.y + 0.5) * size - small / 2;
    if (portrait) {
      paintPersonToken(graphics, { px, py, size: small }, portrait, PLATE_RING, false);
    }
    if (named && character) {
      names.show(
        plate.id,
        shortName(character.name),
        left + (plate.tile.x + 0.5) * size,
        top + (plate.tile.y + 0.86) * size,
        size,
      );
    }
  }
}
