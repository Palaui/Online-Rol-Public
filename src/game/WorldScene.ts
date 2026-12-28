import Phaser from 'phaser';
import { MOUNT_EMOJI, MOUNT_SVG } from '../content/mountEmoji.ts';
import { text } from '../content/text/texts.ts';
import { veinMood } from '../core/decisions/decisions.ts';
import type { Tile } from '../core/map/battleMap.ts';
import type { Brush } from '../core/map/brush.ts';
import { type MountIcon, ridingMount } from '../core/mounts/mounts.ts';
import { placeQuestMark, questTargets } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { placeFacts } from '../core/world/placeFacts.ts';
import type { Place } from '../core/world/places.ts';
import { partyTile, pathSeen } from '../core/world/places.ts';
import { sunlightAt } from '../core/world/sun.ts';
import { MINUTES_PER_HOUR } from '../core/world/travelTime.ts';
import { weatherToday } from '../core/world/weather.ts';
import { brushTiles, type WorldMap, worldTerrainAt } from '../core/world/worldMap.ts';
import { worldShown } from '../core/world/worldView.ts';
import { createReliefCache } from '../platform/reliefCache.ts';
import {
  forgetStalePointers,
  onGestureEnd,
  pinchDistance,
  TAP_SLOP,
  WHEEL_STEP,
} from './gestures.ts';
import type { FightInsets } from './map/mapCamera.ts';
import { WeatherLayer } from './map/WeatherLayer.ts';
import { PaintedWorld } from './world/PaintedWorld.ts';
import { type PlaceBadges, paintPlace, pathCurve, pinHead, pinTop } from './world/placePainter.ts';
import { RiverMood } from './world/RiverMood.ts';
import { type LabelSpot, WorldLabels } from './world/WorldLabels.ts';
import { WorldLife } from './world/WorldLife.ts';
import { WaterGlints } from './world/waterGlints.ts';
import { WorldEdge } from './world/worldEdge.ts';
import { pointAlong, WorldRoads } from './world/worldRoads.ts';

const MARGIN = 12;
const WEATHER_DEPTH = 1.5;
const BOTTOM_SPACE = 84;
const CELL = 24;
const MOST_ZOOM_OVER_FIT = 8;
const FOCUS_ZOOM_OVER_FIT = 2.5;
const EDGE_DEPTH = 1.5;
const PAINTED_DEPTH = 1.2;
const LABEL_DEPTH = 5;
const PAINTING_DEPTH = 7;
const PLACE_SHARE = 1.3;
const SMALLEST_PLACE = 26;
const LABEL_PIXELS = 12;
const LABELS_FROM_CELL = 9;
const PIN_REACH = 1.2;
const BANNER_PIXELS = 26;
const BANNER_HALO = 0xfbf6ea;
const BANNER_BESIDE = 0.66;
const BANNER_DROP = 0.3;
const MOUNT_FONT_PIXELS = 48;
const MOUNT_ART_PIXELS = 96;
const MOUNT_BESIDE = 0.5;
const MOUNT_RISE = 0.3;
const MOUNT_RADIUS = 0.38;
const TRAVEL_MILLISECONDS = 1100;
const TRAVEL_MILLISECONDS_PER_HOUR = 300;
const LONGEST_TRAVEL_MILLISECONDS = 3600;
const STEPS_PER_TRAVEL = 14;
const STEP_FADE_MILLISECONDS = 2600;
const STEP_DEPTH = 2.5;
const LIFE_FRAME_MILLISECONDS = 33;

export interface WorldView {
  readonly store: Store;
  readonly brush: Brush;
  readonly fightInsets: () => FightInsets;
  readonly onWorldTap: (tile: Tile) => void;
}

interface Pinch {
  readonly distance: number;
  readonly zoom: number;
}

function badgesOf(state: GameState, place: Place): PlaceBadges {
  const facts = placeFacts(state, place);
  return {
    completed: facts.completed,
    unexplored: facts.unexplored,
    finds: facts.chests + facts.books,
    sign: place.sign ?? null,
  };
}

export class WorldScene extends Phaser.Scene {
  private readonly view: WorldView;
  private readonly roads = new WorldRoads();
  private paintedWorld?: PaintedWorld;
  private paintingNote?: Phaser.GameObjects.Text;
  private weather?: WeatherLayer;
  private routes?: Phaser.GameObjects.Graphics;
  private sites?: Phaser.GameObjects.Graphics;
  private ghosts?: Phaser.GameObjects.Graphics;
  private labels?: WorldLabels;
  private drawQueued = false;
  private edge?: WorldEdge;
  private life?: WorldLife;
  private glints?: WaterGlints;
  private rivers?: RiverMood;
  private banner?: Phaser.GameObjects.Container;
  private bannerPlace: string | null = null;
  private travelling = false;
  private readonly loadingMounts = new Set<string>();
  private steps?: Phaser.GameObjects.Graphics;
  private footprints: { x: number; y: number; at: number }[] = [];
  private bannerTime: number | null = null;
  private stepsShown = false;
  private lifeAt = 0;
  private pressedAt: { x: number; y: number } | null = null;
  private dragging = false;
  private pinch: Pinch | null = null;
  private zoom = 0;
  private centre = { x: 0, y: 0 };
  private fitted = '';

  constructor(view: WorldView) {
    super({ key: 'world', active: true });
    this.view = view;
  }

  create() {
    this.paintedWorld = new PaintedWorld(this, PAINTED_DEPTH, createReliefCache());
    this.labels = new WorldLabels(this, LABEL_DEPTH);
    this.edge = new WorldEdge(this, CELL);
    this.life = new WorldLife(this, CELL);
    this.glints = new WaterGlints(this, CELL);
    this.rivers = new RiverMood(this, CELL);
    this.weather = new WeatherLayer(this, WEATHER_DEPTH);
    this.steps = this.add.graphics().setDepth(STEP_DEPTH);
    this.routes = this.add.graphics().setDepth(2);
    this.ghosts = this.add.graphics().setDepth(3).setAlpha(0.45);
    this.sites = this.add.graphics().setDepth(4);
    this.paintingNote = this.add
      .text(0, 0, text('world_painting'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        color: '#f3ead2',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(PAINTING_DEPTH);
    this.banner = this.add
      .container(0, 0, [
        this.add.graphics(),
        this.add.graphics(),
        this.add.text(0, 0, '', { fontSize: `${MOUNT_FONT_PIXELS}px` }).setOrigin(0.5, 0.5),
        this.add.image(0, 0, '__DEFAULT').setVisible(false),
      ])
      .setDepth(6)
      .setVisible(false);
    this.input.addPointer(1);
    const redraw = () => this.scheduleDraw();
    const unsubscribe = [this.view.store.subscribe(redraw), this.view.brush.subscribe(redraw)];
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      for (const stop of unsubscribe) {
        stop();
      }
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, redraw);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) =>
      this.press(pointer),
    );
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) =>
      this.drag(pointer),
    );
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      this.release(pointer);
      this.dragging = false;
      this.pinch = null;
    });
    onGestureEnd(this, () => {
      this.pressedAt = null;
      this.dragging = false;
      this.pinch = null;
    });
    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (pointer: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
        if (this.shown()) {
          this.zoomAround(pointer, dy > 0 ? 1 / WHEEL_STEP : WHEEL_STEP);
        }
      },
    );
    redraw();
  }

  update(time: number) {
    if (!this.cameras.main.visible) {
      return;
    }
    const camera = this.cameras.main;
    this.paintingNote
      ?.setVisible(!(this.paintedWorld?.ready ?? false))
      .setPosition(camera.width / 2, camera.height / 2);
    const state = this.view.store.getState();
    const { journey } = state;
    const view = camera.worldView;
    this.weather?.set(weatherToday(state));
    this.weather?.place(view.x, view.y, 1 / camera.zoom);
    this.weather?.update(time, camera.width, camera.height);
    this.drawSteps(time);
    if (time - this.lifeAt >= LIFE_FRAME_MILLISECONDS) {
      this.lifeAt = time;
      const night = sunlightAt(journey.time).night;
      this.life?.tick(time, this.zoom, night);
      this.glints?.tick(time, this.zoom, night);
    }
  }

  private drawSteps(time: number) {
    const steps = this.steps;
    if (!steps || (this.footprints.length === 0 && !this.stepsShown)) {
      return;
    }
    this.stepsShown = this.footprints.length > 0;
    this.footprints = this.footprints.filter((each) => time - each.at < STEP_FADE_MILLISECONDS);
    steps.clear();
    const size = Math.max(CELL * 0.08, 2 / this.zoom);
    for (const step of this.footprints) {
      steps.fillStyle(0x3a2f25, 0.55 * (1 - (time - step.at) / STEP_FADE_MILLISECONDS));
      steps.fillCircle(step.x, step.y, size);
    }
  }

  private shown(): boolean {
    return worldShown(this.view.store.getState(), this.view.brush.get());
  }

  private viewport() {
    const { top, left, right, bottom } = this.view.fightInsets();
    const y = Math.max(MARGIN, top);
    return {
      x: left + MARGIN,
      y,
      width: Math.max(1, this.scale.width - left - right - MARGIN * 2),
      height: Math.max(1, this.scale.height - y - (bottom > 0 ? BOTTOM_SPACE : MARGIN)),
    };
  }

  private fitZoom(world: WorldMap): number {
    const { width, height } = this.viewport();
    return Math.min(width / (world.width * CELL), height / (world.height * CELL));
  }

  private place(world: WorldMap) {
    const camera = this.cameras.main;
    const view = this.viewport();
    camera.setViewport(view.x, view.y, view.width, view.height);
    const fit = this.fitZoom(world);
    const sizeKey = `${world.width}|${world.height}|${view.width}|${view.height}`;
    if (this.fitted !== sizeKey) {
      const party = partyTile(this.view.store.getState());
      this.zoom = party ? fit * FOCUS_ZOOM_OVER_FIT : fit;
      this.centre = party
        ? { x: (party.x + 0.5) * CELL, y: (party.y + 0.5) * CELL }
        : { x: (world.width * CELL) / 2, y: (world.height * CELL) / 2 };
      this.fitted = sizeKey;
    }
    const { worldFocus } = this.view.brush.get();
    if (worldFocus) {
      this.zoom = fit * FOCUS_ZOOM_OVER_FIT;
      this.centre = { x: (worldFocus.x + 0.5) * CELL, y: (worldFocus.y + 0.5) * CELL };
      this.view.brush.set({ worldFocus: null });
    }
    this.zoom = Math.min(fit * MOST_ZOOM_OVER_FIT, Math.max(fit, this.zoom));
    const clampAxis = (centre: number, span: number, seen: number) =>
      seen >= span ? span / 2 : Math.min(span - seen / 2, Math.max(seen / 2, centre));
    this.centre = {
      x: clampAxis(this.centre.x, world.width * CELL, view.width / this.zoom),
      y: clampAxis(this.centre.y, world.height * CELL, view.height / this.zoom),
    };
    camera.setZoom(this.zoom);
    camera.centerOn(this.centre.x, this.centre.y);
  }

  private tileAt(world: WorldMap, pointer: Phaser.Input.Pointer): Tile | null {
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tile = { x: Math.floor(point.x / CELL), y: Math.floor(point.y / CELL) };
    return worldTerrainAt(world, tile) === null ? null : tile;
  }

  private painting(): boolean {
    const state = this.view.store.getState();
    const { worldMode, worldTool } = this.view.brush.get();
    return state.profile === 'master' && worldMode === 'terrain' && worldTool !== 'look';
  }

  private press(pointer: Phaser.Input.Pointer) {
    if (!this.shown()) {
      return;
    }
    forgetStalePointers(this.input, pointer);
    const distance = pinchDistance(this.input, pointer);
    if (distance !== null) {
      this.pinch = { distance, zoom: this.zoom };
      this.dragging = false;
      return;
    }
    this.dragging = true;
    this.pressedAt = { x: pointer.x, y: pointer.y };
    if (this.painting()) {
      this.paintAt(pointer);
    }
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

  private drag(pointer: Phaser.Input.Pointer) {
    if (!this.shown() || !pointer.isDown) {
      return;
    }
    const distance = pinchDistance(this.input, pointer);
    if (this.pinch && distance !== null) {
      this.zoom = (this.pinch.zoom * distance) / this.pinch.distance;
      this.scheduleDraw();
      return;
    }
    if (!this.dragging) {
      return;
    }
    if (this.painting()) {
      this.paintAt(pointer);
      return;
    }
    this.centre = {
      x: this.centre.x - (pointer.x - pointer.prevPosition.x) / this.zoom,
      y: this.centre.y - (pointer.y - pointer.prevPosition.y) / this.zoom,
    };
    this.place(this.view.store.getState().world);
  }

  private release(pointer: Phaser.Input.Pointer) {
    const start = this.pressedAt;
    this.pressedAt = null;
    if (!this.shown() || !start || this.pinch || this.painting()) {
      return;
    }
    if (Phaser.Math.Distance.Between(start.x, start.y, pointer.x, pointer.y) > TAP_SLOP) {
      return;
    }
    const tile = this.pinAt(pointer) ?? this.tileAt(this.view.store.getState().world, pointer);
    if (tile) {
      this.view.onWorldTap(tile);
    }
  }

  private pinAt(pointer: Phaser.Input.Pointer): Tile | null {
    const state = this.view.store.getState();
    const point = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const size = Math.max(CELL * PLACE_SHARE, SMALLEST_PLACE / this.zoom);
    const hit = Object.values(state.places).find((place) => {
      if (!place.discovered && state.profile !== 'master') {
        return false;
      }
      const head = pinHead(
        { x: (place.tile.x + 0.5) * CELL, y: (place.tile.y + 0.5) * CELL },
        size,
        place.discovered,
      );
      return Math.hypot(point.x - head.x, point.y - head.y) <= head.radius * PIN_REACH;
    });
    return hit ? hit.tile : null;
  }

  private zoomAround(pointer: Phaser.Input.Pointer, factor: number) {
    const camera = this.cameras.main;
    const before = camera.getWorldPoint(pointer.x, pointer.y);
    this.zoom *= factor;
    this.draw();
    const after = camera.getWorldPoint(pointer.x, pointer.y);
    this.centre = { x: this.centre.x + before.x - after.x, y: this.centre.y + before.y - after.y };
    this.draw();
  }

  private paintAt(pointer: Phaser.Input.Pointer) {
    const state = this.view.store.getState();
    const tile = this.tileAt(state.world, pointer);
    const { worldTool, worldBrush } = this.view.brush.get();
    if (!tile || worldTool === 'look') {
      return;
    }
    this.view.store.dispatch({
      type: 'paintWorld',
      tiles: brushTiles(tile, worldBrush),
      terrain: worldTool,
    });
  }

  private draw() {
    if (!this.sites) {
      return;
    }
    if (!this.shown()) {
      this.cameras.main.setVisible(false);
      return;
    }
    this.cameras.main.setVisible(true);
    const { world } = this.view.store.getState();
    this.place(world);
    {
      const state = this.view.store.getState();
      this.paintedWorld?.show(
        world,
        Object.values(state.places).filter((each) => each.discovered || state.profile === 'master'),
        this.roads.painted(
          world,
          Object.values(state.paths),
          state.places,
          (path) => pathSeen(state, path) || state.profile === 'master',
        ),
        CELL,
        this.view.store.askRelief,
      );
      if (!this.travelling) {
        this.paintedWorld?.light(this.view.store.getState().journey.time, false);
      }
    }
    this.edge?.show(world, EDGE_DEPTH);
    this.life?.set(world);
    this.glints?.set(world);
    const mood = veinMood(this.view.store.getState());
    this.glints?.setMood(mood);
    this.rivers?.set(world, mood);
    this.drawPlaces();
    this.drawBanner();
  }

  private mountTexture(icon: MountIcon): string | null {
    const art = MOUNT_SVG[icon];
    if (!art) {
      return null;
    }
    const key = `mount-${icon}`;
    if (this.textures.exists(key)) {
      return key;
    }
    if (!this.loadingMounts.has(key)) {
      this.loadingMounts.add(key);
      const image = new Image(MOUNT_ART_PIXELS, MOUNT_ART_PIXELS);
      image.onload = () => {
        this.textures.addImage(key, image);
        this.scheduleDraw();
      };
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.replace('width="100%" height="100%"', `width="${MOUNT_ART_PIXELS}" height="${MOUNT_ART_PIXELS}"`))}`;
    }
    return null;
  }

  private drawBanner() {
    const banner = this.banner;
    const flag = banner?.first as Phaser.GameObjects.Graphics | undefined;
    if (!banner || !flag) {
      return;
    }
    const state = this.view.store.getState();
    const place = state.journey.place === null ? undefined : state.places[state.journey.place];
    if (!place) {
      banner.setVisible(false);
      this.bannerPlace = null;
      return;
    }
    const size = Math.max(CELL, BANNER_PIXELS / this.zoom);
    const riding = ridingMount(state);
    const badge = banner.list[1] as Phaser.GameObjects.Graphics | undefined;
    const mount = banner.list[2] as Phaser.GameObjects.Text | undefined;
    const centre = { x: size * MOUNT_BESIDE, y: -size * MOUNT_RISE };
    badge?.clear();
    if (riding) {
      badge?.fillStyle(BANNER_HALO, 1);
      badge?.fillCircle(centre.x, centre.y, size * MOUNT_RADIUS);
      badge?.lineStyle(Math.max(1, size * 0.07), 0x2a2420, 1);
      badge?.strokeCircle(centre.x, centre.y, size * MOUNT_RADIUS);
    }
    const art = banner.list[3] as Phaser.GameObjects.Image | undefined;
    const drawn = riding ? this.mountTexture(riding.mount.icon) : null;
    mount
      ?.setText(riding && !drawn ? MOUNT_EMOJI[riding.mount.icon] : '')
      .setScale((size * MOUNT_RADIUS * 1.5) / MOUNT_FONT_PIXELS)
      .setPosition(centre.x, centre.y);
    if (art) {
      art.setVisible(drawn !== null);
      if (drawn) {
        art
          .setTexture(drawn)
          .setDisplaySize(size * MOUNT_RADIUS * 1.6, size * MOUNT_RADIUS * 1.6)
          .setPosition(centre.x, centre.y);
      }
    }
    flag.clear();
    flag.lineStyle(Math.max(3, size * 0.2), BANNER_HALO, 1);
    flag.lineBetween(0, 0, 0, -size * 1.1);
    flag.strokeTriangle(0, -size * 1.1, size * 0.7, -size * 0.88, 0, -size * 0.62);
    flag.lineStyle(Math.max(1, size * 0.07), 0x2a2420, 1);
    flag.lineBetween(0, 0, 0, -size * 1.1);
    flag.fillStyle(0xf6d77a, 1);
    flag.fillTriangle(0, -size * 1.1, size * 0.7, -size * 0.88, 0, -size * 0.62);
    flag.strokeTriangle(0, -size * 1.1, size * 0.7, -size * 0.88, 0, -size * 0.62);
    const placeSize = Math.max(CELL * PLACE_SHARE, SMALLEST_PLACE / this.zoom);
    const target = {
      x: (place.tile.x + 0.5) * CELL + placeSize * BANNER_BESIDE,
      y: (place.tile.y + 0.5) * CELL + placeSize * BANNER_DROP,
    };
    const before = this.bannerPlace === null ? undefined : state.places[this.bannerPlace];
    const hours = (state.journey.time - (this.bannerTime ?? state.journey.time)) / MINUTES_PER_HOUR;
    this.bannerTime = state.journey.time;
    banner.setVisible(true);
    if (!before || before.id === place.id) {
      if (!this.travelling) {
        banner.setPosition(target.x, target.y);
      }
      this.bannerPlace = place.id;
      return;
    }
    const start = { x: banner.x, y: banner.y };
    const { control } = pathCurve(start, target);
    const road = this.roads.between(
      state.world,
      Object.values(state.paths),
      state.places,
      before.id,
      place.id,
    );
    const offset = {
      x: target.x - (place.tile.x + 0.5) * CELL,
      y: target.y - (place.tile.y + 0.5) * CELL,
    };
    this.bannerPlace = place.id;
    const ride = { share: 0 };
    let stepped = 0;
    this.travelling = true;
    this.tweens.add({
      targets: ride,
      share: 1,
      duration: Math.min(
        LONGEST_TRAVEL_MILLISECONDS,
        TRAVEL_MILLISECONDS + Math.max(0, hours) * TRAVEL_MILLISECONDS_PER_HOUR,
      ),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.travelling = false;
        flag.setY(0);
        this.paintedWorld?.light(state.journey.time, false);
      },
      onUpdate: () => {
        const t = ride.share;
        this.paintedWorld?.light(state.journey.time - (1 - t) * hours * MINUTES_PER_HOUR, true);
        const along = road ? pointAlong(road, t) : null;
        const x = along
          ? along.x * CELL + offset.x
          : (1 - t) ** 2 * start.x + 2 * (1 - t) * t * control.x + t ** 2 * target.x;
        const y = along
          ? along.y * CELL + offset.y
          : (1 - t) ** 2 * start.y + 2 * (1 - t) * t * control.y + t ** 2 * target.y;
        banner.setPosition(x, y);
        flag.setY(-Math.abs(Math.sin(t * Math.PI * STEPS_PER_TRAVEL)) * size * 0.15);
        if (t * STEPS_PER_TRAVEL >= stepped + 1) {
          stepped += 1;
          this.footprints.push({
            x,
            y: y + (stepped % 2 === 0 ? 1 : -1) * size * 0.08,
            at: this.time.now,
          });
        }
      },
    });
  }

  private drawPlaces() {
    const routes = this.routes;
    const sites = this.sites;
    const ghosts = this.ghosts;
    if (!routes || !sites || !ghosts) {
      return;
    }
    routes.clear();
    sites.clear();
    ghosts.clear();
    const state = this.view.store.getState();
    const isMaster = state.profile === 'master';
    const { pathStart } = this.view.brush.get();
    const centre = (tile: Tile) => ({ x: (tile.x + 0.5) * CELL, y: (tile.y + 0.5) * CELL });
    const size = Math.max(CELL * PLACE_SHARE, SMALLEST_PLACE / this.zoom);
    const named = CELL * this.zoom >= LABELS_FROM_CELL;
    const targets = questTargets(state);
    const spots: LabelSpot[] = [];
    for (const place of Object.values(state.places)) {
      if (!place.discovered && !isMaster) {
        continue;
      }
      const point = centre(place.tile);
      paintPlace(
        place.discovered ? sites : ghosts,
        place,
        point,
        size,
        place.id === pathStart,
        place.discovered
          ? (placeQuestMark(state, place.maps) ?? (targets.has(place.id) ? 'target' : null))
          : null,
        true,
        place.discovered ? badgesOf(state, place) : null,
      );
      if (named) {
        spots.push({
          id: place.id,
          x: point.x,
          y: point.y,
          words: place.name,
          pixels: LABEL_PIXELS,
          dim: !place.discovered,
          mark: size * 1.1,
          above: pinTop(size),
        });
      }
    }
    this.labels?.showAll(spots, this.zoom);
    this.labels?.dropUnused();
  }
}
