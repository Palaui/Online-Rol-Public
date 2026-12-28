import Phaser from 'phaser';
import type { Fight } from '../core/fight/fight.ts';
import { mapAtHome } from '../core/home/homeDecor.ts';
import { type BattleMap, TERRAIN_CODES, type Tile, terrainAt } from '../core/map/battleMap.ts';
import { type Brush, type BrushState, TEXT_SCALES } from '../core/map/brush.ts';
import { isFoggy } from '../core/map/fog.ts';
import { EVERYONE, mapSeenBy, PARTY } from '../core/map/secrets.ts';
import type { ZoomPad } from '../core/map/zoomPad.ts';
import type { GameState } from '../core/state/gameState.ts';
import { actingFighter } from '../core/state/roam.ts';
import type { Store } from '../core/state/store.ts';
import { sunlightAt } from '../core/world/sun.ts';
import { weatherOn } from '../core/world/weather.ts';
import {
  forgetStalePointers,
  onGestureEnd,
  pinchDistance,
  TAP_SLOP,
  WHEEL_STEP,
} from './gestures.ts';
import { ArtLoader } from './map/ArtLoader.ts';
import { hasArt } from './map/artKit.ts';
import { paintMeasure, paintObstacles, paintSelectedDecor } from './map/editorMarks.ts';
import { paintFightMarks } from './map/fightMarks.ts';
import type { MapSteering } from './map/Joystick.ts';
import { type FightInsets, fitLayout, MapCamera } from './map/mapCamera.ts';
import {
  clearLayers,
  createLayers,
  drawCover,
  drawStanding,
  type Layers,
  type Sight,
} from './map/mapLayers.ts';
import { SecretPings } from './map/secretPings.ts';
import { paintSecrets } from './map/secretsLayer.ts';
import { type StagedSight, StageView } from './map/stageView.ts';
import { terrainKeyOf } from './map/terrainKey.ts';
import { paintWater, type TileLayout } from './map/terrainPainter.ts';
import { paintThrown } from './map/thrownPainter.ts';

const STAGE_FADE_MILLISECONDS = 600;
const WATER_FRAME_MILLISECONDS = 50;
const GLOW_MILLISECONDS = 1400;

export interface MapView {
  readonly store: Store;
  readonly brush: Brush;
  readonly onFightTile: (tile: Tile) => void;
  readonly onEditTile: (map: BattleMap, tile: Tile, isFirst: boolean) => void;
  readonly onEditPoint: (
    map: BattleMap,
    point: { readonly x: number; readonly y: number },
    isFirst: boolean,
  ) => void;
  readonly zoomPad: ZoomPad;
  readonly fightInsets: () => FightInsets;
  readonly steer: MapSteering;
}

interface Pinch {
  readonly distance: number;
  readonly size: number;
}

export class MapScene extends Phaser.Scene {
  private readonly view: MapView;
  private readonly camera: MapCamera;
  private layers?: Layers;
  private lastWater = 0;
  private painting = false;
  private pressedAt: { x: number; y: number } | null = null;
  private dragging = false;
  private pinch: Pinch | null = null;
  private drawQueued = false;
  private pings: SecretPings | null = null;
  private stage: StageView | null = null;
  private staged: StagedSight | null = null;

  constructor(view: MapView) {
    super({ key: 'map', active: true });
    this.view = view;
    this.camera = new MapCamera(
      () => this.scale,
      view.fightInsets,
      (map) => view.store.getState().profile !== 'master' && isFoggy(map),
    );
  }

  create() {
    const scratch = this.make.graphics({}, false);
    const art = new ArtLoader(this, () => {
      this.layers?.terrain.forget();
      this.layers?.below.forget();
      this.scheduleDraw();
    });
    this.layers = createLayers(this, art, scratch, this.view.steer);
    this.pings = new SecretPings(this);
    this.stage = new StageView(this);
    const redraw = () => this.scheduleDraw();
    this.input.addPointer(1);
    const unsubscribe = [
      this.view.store.subscribe(redraw),
      this.view.brush.subscribe(redraw),
      this.view.zoomPad.subscribe((factor) => {
        const map = this.cameraMap();
        if (map) {
          const area = this.camera.area();
          this.zoomAround(map, area.left + area.width / 2, area.top + area.height / 2, factor);
        }
      }),
    ];
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      for (const stop of unsubscribe) {
        stop();
      }
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, redraw);
    this.listen();
    redraw();
  }

  private listen() {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      if (this.staged) {
        return;
      }
      const map = this.cameraMap();
      if (map) {
        this.pressFight(map, pointer);
        return;
      }
      this.painting = true;
      this.touch(pointer, true);
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.staged) {
        return;
      }
      const map = this.cameraMap();
      if (map) {
        this.dragFight(map, pointer);
        return;
      }
      if (this.painting && pointer.isDown) {
        this.touch(pointer, false);
      }
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      if (this.staged) {
        return;
      }
      const map = this.cameraMap();
      if (map) {
        this.releaseFight(map, pointer);
      }
      this.painting = false;
    });
    onGestureEnd(this, () => {
      this.layers?.stick.release();
      this.pressedAt = null;
      this.dragging = false;
      this.pinch = null;
      this.painting = false;
    });
    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
        const map = this.staged ? undefined : this.cameraMap();
        if (map) {
          this.zoomAround(map, pointer.x, pointer.y, dy > 0 ? 1 / WHEEL_STEP : WHEEL_STEP);
        }
      },
    );
  }

  private scheduleDraw() {
    if (this.drawQueued) {
      return;
    }
    this.drawQueued = true;
    requestAnimationFrame(() => {
      this.drawQueued = false;
      this.draw();
    });
  }

  update(time: number, delta: number) {
    if (this.camera.glideOn(delta) || this.stage?.playing(this.staged)) {
      this.scheduleDraw();
    }
    const layers = this.layers;
    layers?.glows.setAlpha(0.55 + 0.45 * Math.sin((time / GLOW_MILLISECONDS) * Math.PI * 2));
    layers?.weather.update(time, this.scale.width, this.scale.height);
    const map = this.currentMap();
    if (map && layers) {
      const layout = this.layout(map);
      layers.flicker.update(time, layout);
      layers.motes.update(time, layout);
    }
    if (!map || !layers || time - this.lastWater < WATER_FRAME_MILLISECONDS) {
      return;
    }
    this.lastWater = time;
    if (!hasWater(map)) {
      return;
    }
    if (hasArt(map.style)) {
      layers.waterEffects.update(time, this.layout(map), layers.water);
    } else {
      paintWater(layers.water, map, this.layout(map), time, this.scale);
    }
  }

  private shownState(): GameState {
    return this.view.brush.get().scenePreview ?? this.view.store.getState();
  }

  private currentMap(): BattleMap | undefined {
    const state = this.view.store.getState();
    if (this.staged) {
      return this.staged.map;
    }
    const map =
      state.profile === 'master'
        ? state.viewingMap === null
          ? undefined
          : state.maps[state.viewingMap]
        : state.fight && this.view.brush.get().playerView === 'fight'
          ? state.maps[state.fight.map]
          : undefined;
    return map && mapAtHome(state, map);
  }

  private fightHere(state: GameState, map: BattleMap): Fight | undefined {
    return state.fight?.map === map.id ? state.fight : undefined;
  }

  private viewing(map: BattleMap): boolean {
    const state = this.view.store.getState();
    return (
      state.profile === 'master' &&
      !this.fightHere(state, map) &&
      this.view.brush.get().editorFolded
    );
  }

  private cameraMap(): BattleMap | undefined {
    const map = this.currentMap();
    return map && (this.fightHere(this.view.store.getState(), map) || this.viewing(map))
      ? map
      : undefined;
  }

  private layout(map: BattleMap): TileLayout {
    return this.staged || this.fightHere(this.view.store.getState(), map) || this.viewing(map)
      ? this.camera.layout(map)
      : fitLayout(this.scale, this.view.fightInsets(), map);
  }

  private zoomAround(map: BattleMap, x: number, y: number, factor: number) {
    this.camera.zoomAround(map, x, y, factor);
    this.scheduleDraw();
  }

  private pressFight(map: BattleMap, pointer: Phaser.Input.Pointer) {
    forgetStalePointers(this.input, pointer);
    const distance = pinchDistance(this.input, pointer);
    if (distance !== null) {
      this.layers?.stick.release();
      this.pinch = { distance, size: this.layout(map).size };
      this.pressedAt = null;
      return;
    }
    this.pressedAt = { x: pointer.x, y: pointer.y };
    this.dragging = false;
    this.layers?.stick.press(
      pointer,
      pointer.wasTouch &&
        pointer.x < this.scale.width / 2 &&
        this.fightHere(this.view.store.getState(), map) !== undefined,
    );
  }

  private dragFight(map: BattleMap, pointer: Phaser.Input.Pointer) {
    if (!pointer.isDown) {
      return;
    }
    const distance = pinchDistance(this.input, pointer);
    if (this.pinch && distance !== null) {
      this.camera.zoomTo((this.pinch.size * distance) / this.pinch.distance);
      this.scheduleDraw();
      return;
    }
    const start = this.pressedAt;
    if (!start) {
      return;
    }
    const stick = this.layers?.stick.drag(pointer, this.dragging) ?? 'none';
    if (stick === 'steered') {
      this.dragging = true;
    }
    if (stick !== 'none') {
      return;
    }
    if (
      !this.dragging &&
      Phaser.Math.Distance.Between(start.x, start.y, pointer.x, pointer.y) <= TAP_SLOP
    ) {
      return;
    }
    this.dragging = true;
    this.camera.pan(map, pointer.x - pointer.prevPosition.x, pointer.y - pointer.prevPosition.y);
    this.scheduleDraw();
  }

  private releaseFight(map: BattleMap, pointer: Phaser.Input.Pointer) {
    const tapped = this.pressedAt !== null && !this.dragging && this.pinch === null;
    this.layers?.stick.release();
    this.pressedAt = null;
    this.dragging = false;
    this.pinch = null;
    const tile =
      tapped && this.fightHere(this.view.store.getState(), map) ? this.tileAt(map, pointer) : null;
    if (tile) {
      this.view.onFightTile(tile);
    }
  }

  private tileAt(map: BattleMap, pointer: Phaser.Input.Pointer): Tile | null {
    const { size, left, top } = this.layout(map);
    const tile = {
      x: Math.floor((pointer.x - left) / size),
      y: Math.floor((pointer.y - top) / size),
    };
    return terrainAt(map, tile) === null ? null : tile;
  }

  private touch(pointer: Phaser.Input.Pointer, isFirst: boolean) {
    const map = this.currentMap();
    if (
      map &&
      this.view.brush.get().tool === 'decor' &&
      !this.fightHere(this.view.store.getState(), map)
    ) {
      const { size, left, top } = this.layout(map);
      this.view.onEditPoint(
        map,
        { x: (pointer.x - left) / size, y: (pointer.y - top) / size },
        isFirst,
      );
      return;
    }
    const tile = map && this.tileAt(map, pointer);
    if (!map || !tile) {
      return;
    }
    if (this.fightHere(this.view.store.getState(), map)) {
      if (isFirst) {
        this.view.onFightTile(tile);
      }
      return;
    }
    this.view.onEditTile(map, tile, isFirst);
  }

  private draw() {
    const layers = this.layers;
    if (!layers) {
      return;
    }
    layers.graphics.clear();
    layers.marks.clear();
    layers.glows.clear();
    const wasStaged = this.staged !== null;
    this.staged =
      this.stage?.sight(this.shownState(), performance.now(), this.view.brush.get().stageSkips) ??
      null;
    if (wasStaged !== (this.staged !== null)) {
      this.cameras.main.fadeIn(STAGE_FADE_MILLISECONDS, 0, 0, 0);
    }
    const map = this.currentMap();
    if (!map) {
      clearLayers(layers);
      this.stage?.clear();
      return;
    }
    const state = this.staged ? this.shownState() : this.view.store.getState();
    layers.weather.set(weatherOn(state, map));
    const staged = this.staged;
    const fight = staged ? undefined : this.fightHere(state, map);
    const brush = this.view.brush.get();
    layers.names.scaleText(TEXT_SCALES[brush.textSize]);
    const look = staged && this.stage?.look(staged);
    if (staged) {
      this.camera.watch(map, look?.at ?? { x: map.width / 2, y: map.height / 2 }, look?.zoom ?? 1);
    } else if (fight) {
      this.camera.follow(map, fight, actingFighter(state, fight, brush.roamLeader));
      this.camera.lookAtFocus(map, fight, brush.focus);
    } else if (this.viewing(map)) {
      this.camera.lookAround(map);
    }
    const layout = this.layout(map);
    const isMaster = state.profile === 'master';
    const viewer = isMaster ? EVERYONE : state.playMode === 'videogame' ? PARTY : state.selected;
    const scenic = staged && this.stage ? this.stage.scenery(staged) : map;
    const shown = mapSeenBy(scenic, viewer);
    layers.below.draw(state, map, layout, viewer);
    if (layers.terrain.draw(map, shown, layout, state.journey.time)) {
      layers.water.clear();
    }
    const night = sunlightAt(state.journey.time).night;
    layers.flicker.show(shown, terrainKeyOf(shown), night);
    layers.motes.show(shown, terrainKeyOf(shown), night);
    layers.waterEffects.show(
      hasArt(shown.style) ? shown : null,
      hasArt(shown.style) ? terrainKeyOf(shown) : '',
    );
    const sight = { state, map, fight, brush, layout, isMaster, viewer };
    drawStanding(
      layers,
      staged && this.stage
        ? { ...sight, map: { ...scenic, people: this.stage.people(state, staged) } }
        : sight,
    );
    this.stage?.paint(staged, layout);
    layers.scorch.draw(map.scorched, layout);
    if (fight) {
      paintThrown(
        layers.graphics,
        fight.fighters.flatMap((each) => (each.thrown ? [each.thrown.tile] : [])),
        layout,
      );
      paintFightMarks(
        { marks: layers.marks, top: layers.graphics },
        state,
        brush,
        map,
        fight,
        layout,
      );
    } else {
      paintMeasure(layers.graphics, layers.marks, map, brush, layout);
    }
    if (fight) {
      this.pings?.show(map, viewer, layout);
    }
    paintSecrets(
      { graphics: layers.graphics, glows: layers.glows, art: layers.secretArt },
      map,
      layout,
      { viewer, isMaster, linked: linkedSecrets(map, brush) },
    );
    this.drawEditing(layers, sight);
    drawCover(
      layers,
      sight,
      this.camera.area(),
      staged && this.stage ? this.stage.fight(state, staged) : undefined,
    );
  }

  private drawEditing(layers: Layers, sight: Sight) {
    const { map, brush, layout, isMaster } = sight;
    if (isMaster && (brush.tool === 'decor' || brush.tool === 'props')) {
      paintObstacles(layers.graphics, map, layout);
    }
    if (brush.tool === 'decor') {
      paintSelectedDecor(layers.graphics, map, brush.decorSelected, layout);
    }
  }
}

function linkedSecrets(map: BattleMap, brush: BrushState): ReadonlySet<string> {
  if (brush.tool !== 'secrets') {
    return new Set();
  }
  const { linking } = brush;
  return new Set(
    (map.secrets.find((secret) => secret.id === linking)?.links ?? []).concat(linking ?? []),
  );
}

const watered = new WeakMap<BattleMap, boolean>();

function hasWater(map: BattleMap): boolean {
  const known = watered.get(map);
  if (known !== undefined) {
    return known;
  }
  const found = map.tiles.includes(TERRAIN_CODES.water);
  watered.set(map, found);
  return found;
}
