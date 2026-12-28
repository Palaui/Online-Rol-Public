import type Phaser from 'phaser';
import { type Person, tradeOf } from '../../core/map/people.ts';
import { personPortrait } from '../../core/map/personFace.ts';
import { type Badge, paintBadges } from './personBadges.ts';
import { paintBoardToken, paintPersonToken } from './personToken.ts';
import type { TileLayout } from './terrainPainter.ts';

const PERSON_RING = 0x8a7a5c;

export function paintPeople(
  graphics: Phaser.GameObjects.Graphics,
  people: readonly Person[],
  layout: TileLayout,
  chosen: string | null,
  badgesOf: (person: Person) => readonly Badge[] = () => [],
): void {
  const { size, left, top } = layout;
  for (const person of people) {
    const px = left + person.tile.x * size;
    const py = top + person.tile.y * size;
    if (tradeOf(person) === 'board') {
      paintBoardToken(graphics, { px, py, size }, person.id === chosen);
    } else {
      paintPersonToken(
        graphics,
        { px, py, size },
        personPortrait(person),
        PERSON_RING,
        person.id === chosen,
      );
    }
    paintBadges(graphics, badgesOf(person), px + size * 0.5, py + size * 0.04, size);
  }
}
