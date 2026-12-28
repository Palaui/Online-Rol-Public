import type Phaser from 'phaser';
import { hueRotated } from './hueShift.ts';

export function huedTexture(
  scene: Phaser.Scene,
  key: string,
  hue: number | undefined,
): string | null {
  if (!scene.textures.exists(key)) {
    return null;
  }
  if (!hue) {
    return key;
  }
  const hued = `${key}_hue_${hue}`;
  if (scene.textures.exists(hued)) {
    return hued;
  }
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d');
  if (!context) {
    return key;
  }
  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  image.data.set(hueRotated(image.data, hue));
  context.putImageData(image, 0, 0);
  scene.textures.addCanvas(hued, canvas);
  return hued;
}
