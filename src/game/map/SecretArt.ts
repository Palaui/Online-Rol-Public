import type Phaser from 'phaser';
import type { SecretKind } from '../../core/map/battleMap.ts';
import { ART_PIXELS_PER_SQUARE, type ArtPiece, artTextureKey } from './artKit.ts';

const SPENT_TINT = 0x8a8f9c;
const SHADOW = 0x000000;
const SHADOW_ALPHA = 0.35;
const SHADOW_SHIFT = 0.06;
const OPEN_DOOR_TURN = 70;

interface SecretLook {
  readonly piece: ArtPiece;
  readonly angle: number;
  readonly tint: number | null;
}

function lookOf(kind: SecretKind, spent: boolean): SecretLook | null {
  switch (kind) {
    case 'chest':
      return { piece: spent ? 'chestOpen' : 'chest', angle: 0, tint: null };
    case 'trap':
      return { piece: 'trapdoor', angle: 0, tint: spent ? SPENT_TINT : null };
    case 'door':
      return { piece: 'door', angle: spent ? OPEN_DOOR_TURN : 0, tint: spent ? SPENT_TINT : null };
    default:
      return null;
  }
}

interface Shown {
  readonly piece: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  used: boolean;
}

export class SecretArt {
  private readonly scene: Phaser.Scene;
  private readonly depth: number;
  private readonly shown = new Map<string, Shown>();

  constructor(scene: Phaser.Scene, depth: number) {
    this.scene = scene;
    this.depth = depth;
  }

  begin(): void {
    for (const each of this.shown.values()) {
      each.used = false;
    }
  }

  show(id: string, kind: SecretKind, x: number, y: number, size: number, spent: boolean): boolean {
    const look = lookOf(kind, spent);
    if (!look || !this.scene.textures.exists(artTextureKey(look.piece))) {
      return false;
    }
    const key = artTextureKey(look.piece);
    let entry = this.shown.get(id);
    if (!entry) {
      entry = {
        shadow: this.scene.add.image(0, 0, key).setDepth(this.depth),
        piece: this.scene.add.image(0, 0, key).setDepth(this.depth),
        used: true,
      };
      this.shown.set(id, entry);
    }
    entry.used = true;
    const scale = size / ART_PIXELS_PER_SQUARE;
    entry.shadow
      .setTexture(key)
      .setVisible(true)
      .setPosition(x + size * SHADOW_SHIFT * 0.5, y + size * SHADOW_SHIFT)
      .setScale(scale)
      .setAngle(look.angle)
      .setTint(SHADOW)
      .setAlpha(SHADOW_ALPHA);
    entry.piece
      .setTexture(key)
      .setVisible(true)
      .setPosition(x, y)
      .setScale(scale)
      .setAngle(look.angle);
    if (look.tint === null) {
      entry.piece.clearTint();
    } else {
      entry.piece.setTint(look.tint);
    }
    return true;
  }

  end(): void {
    for (const each of this.shown.values()) {
      if (!each.used) {
        each.piece.setVisible(false);
        each.shadow.setVisible(false);
      }
    }
  }

  clear(): void {
    for (const each of this.shown.values()) {
      each.piece.destroy();
      each.shadow.destroy();
    }
    this.shown.clear();
  }
}
