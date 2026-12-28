import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { foundBy } from '../../core/map/secrets.ts';
import type { TileLayout } from './terrainPainter.ts';

const PING_COLOR = 0x5eead4;
const PING_MILLISECONDS = 900;
const PING_REPEATS = 2;
const PING_DEPTH = 5;

export function newlyFound(
  before: BattleMap | null,
  now: BattleMap,
  viewer: string | null,
): BattleMap['secrets'] {
  if (!before || before.id !== now.id) {
    return [];
  }
  return now.secrets.filter(
    (secret) =>
      secret.kind !== 'book' &&
      foundBy(now, secret.id, viewer) &&
      !foundBy(before, secret.id, viewer),
  );
}

export class SecretPings {
  private readonly scene: Phaser.Scene;
  private last: BattleMap | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  show(map: BattleMap, viewer: string | null, layout: TileLayout) {
    const found = newlyFound(this.last, map, viewer);
    this.last = map;
    for (const secret of found) {
      const ring = this.scene.add.graphics().setDepth(PING_DEPTH);
      const x = layout.left + (secret.tile.x + 0.5) * layout.size;
      const y = layout.top + (secret.tile.y + 0.5) * layout.size;
      const grow = { value: 0 };
      this.scene.tweens.add({
        targets: grow,
        value: 1,
        duration: PING_MILLISECONDS,
        repeat: PING_REPEATS,
        onUpdate: () => {
          ring.clear();
          ring.lineStyle(Math.max(3, layout.size * 0.08), PING_COLOR, 1 - grow.value);
          ring.strokeCircle(x, y, layout.size * (0.4 + grow.value * 0.9));
        },
        onComplete: () => ring.destroy(),
      });
    }
  }
}
