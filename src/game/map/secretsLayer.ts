import type Phaser from 'phaser';
import type { BattleMap, SecretKind } from '../../core/map/battleMap.ts';
import { EVERYONE, foundBy, isPassage, isSprung, PARTY } from '../../core/map/secrets.ts';
import { isGate, threadsFor } from '../../core/map/traps.ts';
import { paintLore } from './lorePainter.ts';
import type { SecretArt } from './SecretArt.ts';
import { paintHiddenMark, paintSecret } from './secretPainter.ts';
import type { TileLayout } from './terrainPainter.ts';
import { paintGate, paintThread, paintTrap } from './trapPainter.ts';

const LINK_COLOR = 0x5eead4;
const GLOW_COLOUR = 0xffd56a;
const TUNNEL = 0x5a4a3a;
const TUNNEL_EDGE = 0x2a2018;
const UNUSED_KINDS: readonly SecretKind[] = ['chest', 'lever', 'mark', 'book'];

interface SecretsLayer {
  readonly graphics: Phaser.GameObjects.Graphics;
  readonly glows: Phaser.GameObjects.Graphics;
  readonly art: SecretArt;
}

interface SecretsSeen {
  readonly viewer: string | null;
  readonly isMaster: boolean;
  readonly linked: ReadonlySet<string>;
}

export function paintSecrets(
  layer: SecretsLayer,
  map: BattleMap,
  layout: TileLayout,
  seen: SecretsSeen,
) {
  const { graphics, glows, art } = layer;
  const { viewer, isMaster, linked } = seen;
  const { size, left, top } = layout;
  const finder = isMaster ? PARTY : viewer;
  for (const thread of threadsFor(map, finder)) {
    paintThread(graphics, thread.route, left, top, size);
  }
  art.begin();
  for (const secret of map.secrets) {
    const x = left + secret.tile.x * size;
    const y = top + secret.tile.y * size;
    const known = isMaster || foundBy(map, secret.id, viewer);
    const spent = isSprung(map, secret.id);
    if (secret.kind === 'hanging' && spent) {
      continue;
    }
    const cx = x + size / 2;
    const cy = y + size / 2;
    if (!spent && UNUSED_KINDS.includes(secret.kind) && foundBy(map, secret.id, finder)) {
      glows.fillStyle(GLOW_COLOUR, 0.28);
      glows.fillCircle(cx, cy, size * 0.56);
      glows.lineStyle(Math.max(2, size * 0.07), GLOW_COLOUR, 0.95);
      glows.strokeCircle(cx, cy, size * 0.46);
    }
    if (known && secret.kind === 'door' && isPassage(map, secret.id)) {
      graphics.fillStyle(TUNNEL, 1);
      graphics.fillRect(x, y, size, size);
      graphics.lineStyle(Math.max(1, size * 0.06), TUNNEL_EDGE, 0.9);
      graphics.lineBetween(x, y, x + size, y);
      graphics.lineBetween(x, y + size, x + size, y + size);
    } else if (isGate(map, secret)) {
      paintGate(graphics, cx, cy, size, foundBy(map, secret.id, EVERYONE));
    } else if (known && secret.kind === 'mark' && secret.style) {
      paintLore(graphics, secret.style, cx, cy, size);
    } else if (known && secret.kind === 'trap' && secret.trap && secret.trap !== 'spikes') {
      paintTrap(graphics, map, secret, cx, cy, size, spent);
    } else if (
      (known || secret.kind === 'hanging') &&
      !art.show(secret.id, secret.kind, cx, cy, size, spent)
    ) {
      paintSecret(graphics, secret.kind, cx, cy, size, spent);
    }
    if (!isMaster && known && secret.kind === 'hanging') {
      paintHiddenMark(graphics, cx, cy, size, true);
    }
    if (isMaster && !spent && !foundBy(map, secret.id, PARTY)) {
      paintHiddenMark(graphics, cx, cy, size, false);
    }
    if (isMaster && linked.has(secret.id)) {
      graphics.lineStyle(Math.max(3, size * 0.1), LINK_COLOR, 1);
      graphics.strokeRect(x + size * 0.04, y + size * 0.04, size * 0.92, size * 0.92);
    }
  }
  art.end();
}
