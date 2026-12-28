import { type Fight, type Fighter, fighterSize } from '../../core/fight/fight.ts';
import type { BattleMap } from '../../core/map/battleMap.ts';
import type { TileLayout } from './terrainPainter.ts';

const MARGIN = 16;
const BOTTOM_SPACE = 148;
const LARGEST_TILE = 48;
const FOGGY_VIEW_TILES = 18;
const FOCUS_TILES = 7;
const MOST_ZOOM_OVER_FOCUS = 2.5;
const GLIDE_MILLISECONDS = 110;
const GLIDE_DONE = 0.01;

export const LARGEST_TERRAIN_PIXELS = 4096;
const STAGE_LIFT_SHARE = 0.18;
const STAGE_ZOOM_SHARE = 0.08;

export interface FightInsets {
  readonly top: number;
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
}

interface ScreenSize {
  readonly width: number;
  readonly height: number;
}

interface ScreenArea {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

interface CameraFocus {
  readonly fighter: string | null;
  readonly count: number;
}

export interface ShownRect {
  readonly top: number;
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

export interface ShownPanels {
  readonly screen: ScreenSize;
  readonly topSpace: number;
  readonly gap: number;
  readonly tabBar?: ShownRect;
  readonly toolbar?: ShownRect;
  readonly partyPanel?: ShownRect;
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));

export function screenInsets(panels: ShownPanels): FightInsets {
  const { screen, topSpace, gap, tabBar, toolbar, partyPanel } = panels;
  const barAside = tabBar !== undefined && tabBar.height > tabBar.width;
  const toolbarAside = toolbar !== undefined && toolbar.left > screen.width / 2;
  const rightPanel = toolbarAside ? toolbar : partyPanel;
  return {
    top: toolbarAside ? 0 : topSpace,
    left: barAside ? tabBar.right : 0,
    right: rightPanel ? Math.max(0, screen.width - rightPanel.left + gap) : 0,
    bottom: tabBar && !barAside ? Math.max(0, screen.height - tabBar.top) : 0,
  };
}

export function fitLayout(scale: ScreenSize, insets: FightInsets, map: BattleMap): TileLayout {
  const { top, left, right, bottom } = insets;
  const y = Math.max(MARGIN, top);
  const width = scale.width - left - right - MARGIN * 2;
  const height = scale.height - y - (bottom > 0 ? BOTTOM_SPACE : MARGIN);
  const size = Math.max(4, Math.min(LARGEST_TILE, width / map.width, height / map.height));
  return {
    size,
    left: left + MARGIN + (width - size * map.width) / 2,
    top: y + (height - size * map.height) / 2,
  };
}

export class MapCamera {
  private size: number | null = null;
  private centre: Point = { x: 0, y: 0 };
  private glide: Point | null = null;
  private followed = '';
  private focused = 0;
  private shownMap = '';
  private readonly screen: () => ScreenSize;
  private readonly insets: () => FightInsets;
  private readonly fogged: (map: BattleMap) => boolean;

  constructor(
    screen: () => ScreenSize,
    insets: () => FightInsets,
    fogged: (map: BattleMap) => boolean,
  ) {
    this.screen = screen;
    this.insets = insets;
    this.fogged = fogged;
  }

  area(): ScreenArea {
    const { top, left, right, bottom } = this.insets();
    const screen = this.screen();
    return {
      top,
      left,
      width: Math.max(1, screen.width - left - right),
      height: Math.max(1, screen.height - top - bottom),
    };
  }

  layout(map: BattleMap): TileLayout {
    const area = this.area();
    const size = this.sizeOn(map);
    this.centre = this.clampedCentre(map, this.centre);
    return {
      size,
      left: area.left + area.width / 2 - this.centre.x * size,
      top: area.top + area.height / 2 - this.centre.y * size,
    };
  }

  lookAround(map: BattleMap) {
    const key = `look|${map.id}`;
    if (this.shownMap === key) {
      return;
    }
    this.shownMap = key;
    this.followed = '';
    this.glide = null;
    this.centre = { x: map.width / 2, y: map.height / 2 };
    this.size = this.sizeLimits(map).least;
  }

  follow(map: BattleMap, fight: Fight, current: Fighter | undefined) {
    const arriving = this.shownMap !== map.id;
    if (arriving) {
      this.shownMap = map.id;
      this.size = null;
      this.followed = '';
    }
    if (!arriving && current?.side === 'foes') {
      return;
    }
    const target = current ?? fight.fighters.find((fighter) => fighter.side === 'party');
    const key = `${map.id}|${target?.id}|${target?.tile.x}|${target?.tile.y}`;
    if (!target || key === this.followed) {
      return;
    }
    this.followed = key;
    const goal = middleOf(target);
    if (arriving) {
      this.glide = null;
      this.centre = goal;
      return;
    }
    this.glide = this.clampedCentre(map, goal);
  }

  watch(map: BattleMap, point: Point, zoom: number) {
    const key = `stage|${map.id}`;
    const limits = this.sizeLimits(map);
    const size = Math.min(limits.most, Math.max(limits.least, limits.focus * zoom));
    const lift = (this.area().height * STAGE_LIFT_SHARE) / size;
    const lifted = { x: point.x, y: point.y + lift };
    if (this.shownMap !== key) {
      this.shownMap = key;
      this.followed = '';
      this.glide = null;
      this.size = size;
      this.centre = lifted;
      return;
    }
    if (this.size !== null && Math.abs(this.size - size) > 0.5) {
      this.size += (size - this.size) * STAGE_ZOOM_SHARE;
    }
    const goal = this.clampedCentre(map, lifted);
    if (!this.glide || this.glide.x !== goal.x || this.glide.y !== goal.y) {
      this.glide = goal;
    }
  }

  lookAtFocus(map: BattleMap, fight: Fight, focus: CameraFocus) {
    if (focus.count === this.focused) {
      return;
    }
    this.focused = focus.count;
    const fighter = fight.fighters.find((each) => each.id === focus.fighter);
    if (fighter) {
      this.glide = this.clampedCentre(map, middleOf(fighter));
    }
  }

  zoomAround(map: BattleMap, x: number, y: number, factor: number) {
    const before = this.layout(map);
    const tileX = (x - before.left) / before.size;
    const tileY = (y - before.top) / before.size;
    this.glide = null;
    this.size = before.size * factor;
    const { size } = this.layout(map);
    this.size = size;
    const area = this.area();
    this.centre = {
      x: tileX - (x - area.left - area.width / 2) / size,
      y: tileY - (y - area.top - area.height / 2) / size,
    };
  }

  zoomTo(size: number) {
    this.size = size;
  }

  pan(map: BattleMap, dx: number, dy: number) {
    this.glide = null;
    const { size } = this.layout(map);
    this.centre = { x: this.centre.x - dx / size, y: this.centre.y - dy / size };
  }

  glideOn(delta: number): boolean {
    const goal = this.glide;
    if (!goal) {
      return false;
    }
    const share = 1 - Math.exp(-delta / GLIDE_MILLISECONDS);
    const x = this.centre.x + (goal.x - this.centre.x) * share;
    const y = this.centre.y + (goal.y - this.centre.y) * share;
    const arrived = Math.abs(goal.x - x) < GLIDE_DONE && Math.abs(goal.y - y) < GLIDE_DONE;
    this.centre = arrived ? goal : { x, y };
    if (arrived) {
      this.glide = null;
    }
    return true;
  }

  private sizeOn(map: BattleMap): number {
    const limits = this.sizeLimits(map);
    return clamp(this.size ?? limits.focus, limits.least, limits.most);
  }

  private sizeLimits(map: BattleMap) {
    const { width, height } = this.area();
    const fit = Math.max(
      Math.min(width / map.width, height / map.height),
      this.fogged(map) ? Math.min(width, height) / FOGGY_VIEW_TILES : 0,
    );
    const focus = Math.min(width, height) / FOCUS_TILES;
    const most = Math.min(
      focus * MOST_ZOOM_OVER_FOCUS,
      LARGEST_TERRAIN_PIXELS / (Math.max(map.width, map.height) + 2),
    );
    const least = Math.min(fit, most);
    return { least, focus: clamp(focus, least, most), most };
  }

  private clampedCentre(map: BattleMap, centre: Point): Point {
    return { x: clamp(centre.x, 0, map.width), y: clamp(centre.y, 0, map.height) };
  }
}

function middleOf(fighter: Fighter): Point {
  const half = fighterSize(fighter) / 2;
  return { x: fighter.tile.x + half, y: fighter.tile.y + half };
}
