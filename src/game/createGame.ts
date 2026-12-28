import Phaser from 'phaser';
import { BACKGROUND_COLOR, BackdropScene } from './BackdropScene.ts';
import { MapScene, type MapView } from './MapScene.ts';
import { WorldScene, type WorldView } from './WorldScene.ts';

export function createGame(parent: HTMLElement, mapView: MapView & WorldView): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: BACKGROUND_COLOR,
    antialias: true,
    scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
    scene: [BackdropScene, new WorldScene(mapView), new MapScene(mapView)],
  });
}
