import Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import { ART_PIECE_KEYS, artTextureKey, artUrl } from './artKit.ts';
import { decorKey, decorUrl, missingDecor } from './decorArt.ts';

export class ArtLoader {
  private readonly scene: Phaser.Scene;
  private readonly onLoaded: () => void;
  private readonly loading = new Set<string>();

  constructor(scene: Phaser.Scene, onLoaded: () => void) {
    this.scene = scene;
    this.onLoaded = onLoaded;
  }

  loadArt() {
    this.loadAll(
      ART_PIECE_KEYS.filter((piece) => !this.scene.textures.exists(artTextureKey(piece))).map(
        (piece) => ({ key: artTextureKey(piece), url: artUrl(piece) }),
      ),
    );
  }

  loadDecor(map: BattleMap) {
    this.loadAll(
      missingDecor(this.scene, map).map((piece) => ({
        key: decorKey(piece),
        url: decorUrl(piece),
      })),
    );
  }

  loadPieces(pieces: readonly string[]) {
    this.loadAll(
      pieces
        .filter((piece) => !this.scene.textures.exists(decorKey(piece)))
        .map((piece) => ({ key: decorKey(piece), url: decorUrl(piece) })),
    );
  }

  private loadAll(pieces: readonly { readonly key: string; readonly url: string }[]) {
    const wanted = pieces.filter((piece) => !this.loading.has(piece.key));
    if (wanted.length === 0) {
      return;
    }
    for (const piece of wanted) {
      this.loading.add(piece.key);
      this.scene.load.image(piece.key, piece.url);
    }
    this.scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
      for (const piece of wanted) {
        this.loading.delete(piece.key);
      }
      this.onLoaded();
    });
    this.scene.load.start();
  }
}
