import Phaser from 'phaser';
import {
  type CharacterLook,
  colourOf,
  FOE_LOOK,
  foeLabel,
  frameOf,
  initialsOf,
  lookOf,
  markColour,
  portraitOf,
  shineOf,
} from '../../core/character/look.ts';
import {
  type BackdropMark,
  backdropBase,
  backdropMarks,
  backdropMoves,
  effectMarks,
  PARCHMENT,
} from '../../core/character/lookMarks.ts';
import {
  frameMarkPoints,
  type Point,
  spikeOf,
  starPoints,
  tokenShape,
} from '../../core/character/lookShapes.ts';
import type { Portrait } from '../../core/character/portrait.ts';
import { portraitShapes } from '../../core/character/portraitShapes.ts';
import {
  type Fight,
  type Fighter,
  facingStep,
  fighterHealth,
  fighterInitials,
  fighterSize,
  isDown,
  isHidden,
  isResting,
  isStunned,
} from '../../core/fight/fight.ts';
import { foeMood, MOOD_ICONS } from '../../core/fight/foeMood.ts';
import { fighterStates, STATE_ICONS } from '../../core/fight/states.ts';
import type { Tile } from '../../core/map/battleMap.ts';
import type { BrushState } from '../../core/map/brush.ts';
import { stepsBetween, WALK_STEP_MILLISECONDS } from '../../core/map/pathing.ts';
import type { GameState } from '../../core/state/gameState.ts';
import { paintPortrait } from './portraitPainter.ts';
import type { TileLayout } from './terrainPainter.ts';

const HIDDEN_ALPHA = 0.45;
const RESTING_ALPHA = 0.6;
const PARTY_COLOR = 0xf6d77a;
const FOE_COLOR = 0xe0574a;
const DOWN_COLOR = 0x6b6f7d;
const BODY_COLOR = 0x1b1f2c;
const INK_COLOR = 0x1a1612;
const DOWN_PARCHMENT = 0x9a9488;
const PARCHMENT_SHARE = 0.92;
const PORTRAIT_SHARE = 1.02;
const BADGE_AT = 0.72;
const BADGE_SHARE = 0.34;
const SHADOW_COLOR = 0x000000;
const HEALTH_BACK = 0x0d0f16;
const HEALTH_GOOD = 0x4ade80;
const HEALTH_HURT = 0xfacc15;
const HEALTH_LOW = 0xef4444;
const CROSS_COLOR = 0xef4444;
const GLOW_COLOR = 0xf2c14e;
const GLOW_HALO_COLOR = 0xffe08a;
const MARKER_BOB = 4;
const MARKER_BOB_MILLISECONDS = 520;
const DAMAGE_COLOR = '#ff6b5b';
const MISS_COLOR = '#c8cdda';
const HEAL_COLOR = '#4ade80';
const BOLT_COLOR = 0xfff1c2;
const SLASH_COLOR = 0xffffff;
const BOLT_MILLISECONDS = 260;
const SLASH_MILLISECONDS = 320;
const DAMAGE_STROKE = '#10121a';
const TOKEN_SHARE = 0.36;
const LABEL_SIZE_SHARE = 0.2;
const LONGEST_WALK_STEPS = 24;
const POPUP_MILLISECONDS = 1000;
const FLASH_MILLISECONDS = 160;
const GLOW_MILLISECONDS = 700;
const SHINE_MILLISECONDS = 1200;
const EFFECT_MILLISECONDS = 2400;
const DOWN_ALPHA = 0.45;
const HURT_SHARE = 0.6;
const LOW_SHARE = 0.3;
const DEPTH = 3;
const DOWN_DEPTH = 2.5;
const POPUP_DEPTH = 5;
const CALLOUT_MILLISECONDS = 1800;
const CALLOUT_FADE_MILLISECONDS = 400;
const CALLOUT_COLOR = '#ffd36b';
const ALERT_POP_MILLISECONDS = 260;
const CALLOUT_LINE = 0xe0574a;
const FACING_TIP = 1.55;
const STUN_COLOR = 0xfde047;
const STUN_STARS = 3;
const FACING_BASE = 1.08;
const FACING_HALF = 0.42;

interface TokenView {
  readonly container: Phaser.GameObjects.Container;
  readonly at: { x: number; y: number };
  readonly walk: { value: number };
  readonly nudge: { x: number };
  readonly body: Phaser.GameObjects.Graphics;
  readonly backdrop: Phaser.GameObjects.Graphics;
  readonly face: Phaser.GameObjects.Graphics;
  readonly glow: Phaser.GameObjects.Graphics;
  readonly marker: Phaser.GameObjects.Graphics;
  readonly bob: Phaser.Tweens.Tween;
  readonly shine: Phaser.GameObjects.Graphics;
  readonly aura: Phaser.GameObjects.Graphics;
  readonly phase: { value: number };
  readonly pulse: Phaser.Tweens.Tween;
  spin: Phaser.Tweens.Tween | null;
  glimmer: Phaser.Tweens.Tween | null;
  offset: string;
  readonly label: Phaser.GameObjects.Text;
  readonly bar: Phaser.GameObjects.Graphics;
  readonly badges: Phaser.GameObjects.Text;
  states: string;
  layout: string;
  health: number;
  down: boolean;
  current: boolean;
  tile: string;
  facing: string;
  stunned: boolean;
  style: string;
  effect: string;
  radius: number;
  colour: string;
  look: CharacterLook | null;
  outline: readonly Point[];
}

const parsedColours = new Map<string, number>();

function colourValue(hex: string): number {
  const known = parsedColours.get(hex);
  if (known !== undefined) {
    return known;
  }
  const parsed = Phaser.Display.Color.HexStringToColor(hex).color;
  parsedColours.set(hex, parsed);
  return parsed;
}

function paintBackdrop(
  graphics: Phaser.GameObjects.Graphics,
  marks: readonly BackdropMark[],
  radius: number,
) {
  for (const mark of marks) {
    graphics.fillStyle(colourValue(mark.colour), mark.alpha);
    const size = mark.size * radius;
    if (mark.shape === 'square') {
      graphics.fillRect(mark.x * radius - size, mark.y * radius - size, size * 2, size * 2);
    } else if (mark.shape === 'star') {
      graphics.fillPoints(
        starPoints(mark.x, mark.y, mark.size).map(
          ([x, y]) => new Phaser.Math.Vector2(x * radius, y * radius),
        ),
        true,
      );
    } else {
      graphics.fillCircle(mark.x * radius, mark.y * radius, size);
    }
  }
}

function healthColor(share: number): number {
  if (share <= LOW_SHARE) {
    return HEALTH_LOW;
  }
  return share <= HURT_SHARE ? HEALTH_HURT : HEALTH_GOOD;
}

export class FighterTokens {
  private readonly scene: Phaser.Scene;
  private readonly views = new Map<string, TokenView>();
  private shownStrikes = 0;
  private placing: TileLayout | null = null;
  private announcedKey = '';
  private exploringMap: string | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  clear() {
    for (const view of this.views.values()) {
      this.scene.tweens.killTweensOf(view.phase);
      this.scene.tweens.killTweensOf(view.walk);
      this.scene.tweens.killTweensOf(view.marker);
      view.container.destroy();
    }
    this.views.clear();
  }

  sync(
    state: GameState,
    fight: Fight,
    layout: TileLayout,
    current: string | null,
    placing: string | null,
    unseen: (fighter: Fighter) => boolean = () => false,
  ) {
    const seen = new Set<string>();
    for (const fighter of fight.fighters) {
      const hidden = isHidden(fighter);
      if ((hidden && state.profile !== 'master') || unseen(fighter)) {
        continue;
      }
      seen.add(fighter.id);
      this.syncFighter(
        state,
        fight,
        fighter,
        layout,
        fighter.id === current || fighter.id === placing,
        isStunned(fight, fighter),
      );
      this.views
        .get(fighter.id)
        ?.container.setAlpha(
          hidden
            ? HIDDEN_ALPHA
            : isDown(state, fighter)
              ? DOWN_ALPHA
              : isResting(fighter)
                ? RESTING_ALPHA
                : 1,
        );
    }
    this.announce(fight, layout);
    this.alert(state, fight, layout);
    for (const [id, view] of this.views) {
      if (!seen.has(id)) {
        this.scene.tweens.killTweensOf(view.phase);
        this.scene.tweens.killTweensOf(view.walk);
        this.scene.tweens.killTweensOf(view.marker);
        view.container.destroy();
        this.views.delete(id);
      }
    }
  }

  private center(fighter: Fighter, layout: TileLayout) {
    const at = this.tileCentre(fighter);
    return { x: layout.left + at.x * layout.size, y: layout.top + at.y * layout.size };
  }

  private tileCentre(fighter: Fighter) {
    const half = fighterSize(fighter) / 2;
    return { x: fighter.tile.x + half, y: fighter.tile.y + half };
  }

  private walkTo(
    view: TokenView,
    state: GameState,
    fight: Fight,
    fighter: Fighter,
    goal: { x: number; y: number },
  ) {
    this.scene.tweens.killTweensOf(view.walk);
    const half = fighterSize(fighter) / 2;
    const map = state.maps[fight.map];
    const from = { x: Math.round(view.at.x - half), y: Math.round(view.at.y - half) };
    const tiles = map ? stepsBetween(map, from, fighter.tile, fighterSize(fighter)) : [];
    const points = [
      { x: view.at.x, y: view.at.y },
      ...(tiles.length > 0 && tiles.length <= LONGEST_WALK_STEPS
        ? tiles.map((tile) => ({ x: tile.x + half, y: tile.y + half }))
        : [goal]),
    ];
    view.walk.value = 0;
    this.scene.tweens.add({
      targets: view.walk,
      value: points.length - 1,
      duration: (points.length - 1) * WALK_STEP_MILLISECONDS,
      ease: 'Linear',
      onUpdate: () => {
        const at = Math.min(points.length - 1, view.walk.value);
        const index = Math.floor(at);
        const start = points[index] ?? goal;
        const end = points[index + 1] ?? goal;
        const share = at - index;
        view.at.x = start.x + (end.x - start.x) * share;
        view.at.y = start.y + (end.y - start.y) * share;
        this.place(view);
      },
      onComplete: () => {
        view.at.x = goal.x;
        view.at.y = goal.y;
        this.place(view);
      },
    });
  }

  private place(view: TokenView) {
    const layout = this.placing;
    if (layout) {
      view.container.setPosition(
        layout.left + (view.at.x + view.nudge.x) * layout.size,
        layout.top + view.at.y * layout.size,
      );
    }
  }

  private create(fighter: Fighter, layout: TileLayout): TokenView {
    const glow = this.scene.add.graphics();
    const marker = this.scene.add.graphics();
    const body = this.scene.add.graphics();
    const backdrop = this.scene.add.graphics();
    const face = this.scene.add.graphics();
    const shine = this.scene.add.graphics();
    const aura = this.scene.add.graphics();
    const phase = { value: 0 };
    const bar = this.scene.add.graphics();
    const label = this.scene.add
      .text(0, 0, fighterInitials(fighter.name), {
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const badges = this.scene.add
      .text(0, 0, '', { fontFamily: 'system-ui, sans-serif' })
      .setOrigin(0.5, 1)
      .setStroke('#1a1612', 3);
    const { x, y } = this.center(fighter, layout);
    const container = this.scene.add
      .container(x, y, [aura, glow, body, backdrop, face, shine, label, bar, badges, marker])
      .setDepth(DEPTH);
    const pulse = this.scene.tweens.add({
      targets: glow,
      alpha: { from: 0.8, to: 1 },
      duration: GLOW_MILLISECONDS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const bob = this.scene.tweens.add({
      targets: marker,
      y: { from: 0, to: -MARKER_BOB },
      duration: MARKER_BOB_MILLISECONDS,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    bob.pause();
    marker.setVisible(false);
    const view: TokenView = {
      container,
      marker,
      bob,
      at: this.tileCentre(fighter),
      walk: { value: 0 },
      nudge: { x: 0 },
      body,
      backdrop,
      face,
      glow,
      shine,
      aura,
      phase,
      pulse,
      spin: null,
      glimmer: null,
      offset: '',
      label,
      bar,
      badges,
      states: '',
      layout: '',
      health: Number.NaN,
      down: false,
      current: false,
      tile: '',
      facing: '',
      stunned: false,
      style: '',
      effect: '',
      radius: 0,
      colour: '#ffffff',
      look: null,
      outline: [],
    };
    this.views.set(fighter.id, view);
    return view;
  }

  private paint(
    view: TokenView,
    fighter: Fighter,
    layout: TileLayout,
    down: boolean,
    share: number,
    stunned: boolean,
    look: CharacterLook | null,
    portrait: Portrait | null,
  ) {
    const radius = layout.size * TOKEN_SHARE;
    const own = look ? Phaser.Display.Color.HexStringToColor(colourOf(look)).color : null;
    const side = own ?? (fighter.side === 'party' ? PARTY_COLOR : FOE_COLOR);
    const ring = down ? DOWN_COLOR : side;
    const outline = tokenShape(look?.icon ?? 'circle');
    const scaled = (scale: number, dx = 0, dy = 0) =>
      outline.map(
        ([x, y]) => new Phaser.Math.Vector2(x * radius * scale + dx, y * radius * scale + dy),
      );
    view.body.clear();
    view.body.fillStyle(SHADOW_COLOR, 0.35);
    view.body.fillEllipse(radius * 0.08, radius * 1.02, radius * 1.9, radius * 0.6);
    view.body.fillStyle(INK_COLOR, 1);
    view.body.fillPoints(scaled(1.2), true);
    view.body.fillStyle(ring, 1);
    view.body.fillPoints(scaled(1.08), true);
    view.body.fillStyle(
      down ? DOWN_PARCHMENT : colourValue(look ? backdropBase(look) : PARCHMENT),
      1,
    );
    view.body.fillPoints(scaled(PARCHMENT_SHARE), true);
    if (look && !down) {
      paintBackdrop(view.body, backdropMarks(look, outline, null), radius);
    }
    view.face.clear();
    if (portrait) {
      paintPortrait(view.face, portraitShapes(portrait), 0, 0, radius * PORTRAIT_SHARE);
    }
    if (down) {
      view.face.fillStyle(DOWN_COLOR, DOWN_ALPHA);
      view.face.fillPoints(scaled(PARCHMENT_SHARE), true);
    }
    view.face.lineStyle(Math.max(1, radius * 0.07), INK_COLOR, 1);
    view.face.strokePoints(scaled(PARCHMENT_SHARE), true, true);
    if (view.label.text !== '') {
      view.face.fillStyle(INK_COLOR, 1);
      view.face.fillCircle(radius * BADGE_AT, radius * BADGE_AT, radius * BADGE_SHARE);
      view.face.lineStyle(Math.max(1, radius * 0.06), ring, 1);
      view.face.strokeCircle(radius * BADGE_AT, radius * BADGE_AT, radius * BADGE_SHARE);
    }
    const frame = look && !down ? frameOf(look) : null;
    if (look && frame) {
      for (const mark of frame.marks) {
        const colour = colourValue(markColour(look, frame, mark));
        const points = frameMarkPoints(outline, mark);
        if (mark.kind === 'ring') {
          view.face.lineStyle(Math.max(1.5, radius * mark.width * 2), colour, 1);
          view.face.strokePoints(
            points.map(([px, py]) => new Phaser.Math.Vector2(px * radius, py * radius)),
            true,
            true,
          );
        } else if (mark.kind === 'dots') {
          view.face.fillStyle(colour, 1);
          for (const [px, py] of points) {
            view.face.fillCircle(px * radius, py * radius, mark.size * radius);
          }
        } else {
          view.face.fillStyle(colour, 1);
          for (const point of points) {
            const [a, b, c] = spikeOf(point, mark.length);
            view.face.fillTriangle(
              a[0] * radius,
              a[1] * radius,
              b[0] * radius,
              b[1] * radius,
              c[0] * radius,
              c[1] * radius,
            );
          }
        }
      }
    }
    view.effect = look && !down ? look.effect : '';
    view.radius = radius;
    view.colour = look ? colourOf(look) : '#ffffff';
    view.look = look && !down && backdropMoves(look) ? look : null;
    view.outline = outline;
    this.animate(view);
    this.drawAura(view);
    view.shine.clear();
    const glint = look && !down ? shineOf(look) : null;
    this.glimmer(view, glint !== null);
    if (glint) {
      view.shine.lineStyle(
        Math.max(2, radius * 0.22),
        Phaser.Display.Color.HexStringToColor(glint).color,
        1,
      );
      view.shine.strokePoints(scaled(1), true, true);
    }
    if (down) {
      view.face.lineStyle(Math.max(2, radius * 0.18), CROSS_COLOR, 0.9);
      view.face.lineBetween(-radius * 0.5, -radius * 0.5, radius * 0.5, radius * 0.5);
      view.face.lineBetween(radius * 0.5, -radius * 0.5, -radius * 0.5, radius * 0.5);
    }
    view.glow.clear();
    view.glow.lineStyle(Math.max(8, radius * 0.6), GLOW_HALO_COLOR, 0.4);
    view.glow.strokePoints(scaled(1.55), true, true);
    view.glow.lineStyle(Math.max(5, radius * 0.34), INK_COLOR, 0.85);
    view.glow.strokePoints(scaled(1.34), true, true);
    view.glow.lineStyle(Math.max(4, radius * 0.24), GLOW_COLOR, 1);
    view.glow.strokePoints(scaled(1.34), true, true);
    const tip = -radius * 1.3;
    const wide = Math.max(9, radius * 0.52);
    const head = tip - wide * 0.95;
    const shaft = wide * 0.45;
    const top = head - wide * 0.6;
    const arrow = [
      [0, tip],
      [wide, head],
      [shaft, head],
      [shaft, top],
      [-shaft, top],
      [-shaft, head],
      [-wide, head],
    ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    view.marker.clear();
    view.marker.fillStyle(INK_COLOR, 0.35);
    view.marker.fillEllipse(0, tip + radius * 0.05, wide * 1.2, wide * 0.35);
    view.marker.fillStyle(GLOW_COLOR, 1);
    view.marker.lineStyle(Math.max(2.5, radius * 0.1), INK_COLOR, 1);
    view.marker.fillPoints(arrow, true, true);
    view.marker.strokePoints(arrow, true, true);
    view.label.setFontSize(Math.max(7, layout.size * LABEL_SIZE_SHARE));
    view.label.setPosition(radius * BADGE_AT, radius * BADGE_AT);
    view.label.setColor(down ? '#9aa0b0' : '#f4ede0');
    view.bar.clear();
    if (!down) {
      const width = layout.size * 0.78;
      const height = Math.max(3, layout.size * 0.08);
      const top = radius + height;
      view.bar.fillStyle(HEALTH_BACK, 0.9);
      view.bar.fillRoundedRect(-width / 2, top, width, height, height / 2);
      view.bar.fillStyle(healthColor(share), 1);
      view.bar.fillRoundedRect(
        -width / 2,
        top,
        Math.max(height, width * share),
        height,
        height / 2,
      );
    }
    if (!down) {
      const step = facingStep(fighter.facing);
      const side = { x: -step.y, y: step.x };
      const tip = radius * FACING_TIP;
      const base = radius * FACING_BASE;
      const half = radius * FACING_HALF;
      view.bar.fillStyle(fighter.side === 'party' ? ring : FOE_COLOR, 1);
      view.bar.lineStyle(Math.max(1, radius * 0.08), BODY_COLOR, 1);
      view.bar.fillTriangle(
        step.x * tip,
        step.y * tip,
        step.x * base + side.x * half,
        step.y * base + side.y * half,
        step.x * base - side.x * half,
        step.y * base - side.y * half,
      );
      view.bar.strokeTriangle(
        step.x * tip,
        step.y * tip,
        step.x * base + side.x * half,
        step.y * base + side.y * half,
        step.x * base - side.x * half,
        step.y * base - side.y * half,
      );
    }
    if (stunned && !down) {
      view.bar.fillStyle(STUN_COLOR, 1);
      view.bar.lineStyle(Math.max(1, radius * 0.06), BODY_COLOR, 1);
      for (let star = 0; star < STUN_STARS; star += 1) {
        const angle = -Math.PI / 2 + (star - 1) * 0.55;
        const x = Math.cos(angle) * radius * 1.25;
        const y = Math.sin(angle) * radius * 1.25;
        view.bar.fillCircle(x, y, radius * 0.16);
        view.bar.strokeCircle(x, y, radius * 0.16);
      }
    }
  }

  private animate(view: TokenView) {
    const moving = view.effect !== '' || view.look !== null;
    if (moving && !view.spin) {
      view.spin = this.scene.tweens.add({
        targets: view.phase,
        value: { from: 0, to: 1 },
        duration: EFFECT_MILLISECONDS,
        repeat: -1,
        onUpdate: () => this.drawAura(view),
      });
    } else if (!moving && view.spin) {
      view.spin.remove();
      view.spin = null;
    }
  }

  private glimmer(view: TokenView, on: boolean) {
    if (on && !view.glimmer) {
      view.glimmer = this.scene.tweens.add({
        targets: view.shine,
        alpha: { from: 0, to: 0.85 },
        duration: SHINE_MILLISECONDS,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else if (!on && view.glimmer) {
      view.glimmer.remove();
      view.glimmer = null;
    }
  }

  private drawAura(view: TokenView) {
    view.aura.clear();
    view.backdrop.clear();
    const { radius } = view;
    if (view.look) {
      paintBackdrop(
        view.backdrop,
        backdropMarks(view.look, view.outline, view.phase.value),
        radius,
      );
    }
    if (!view.effect) {
      return;
    }
    for (const mark of effectMarks(view.effect, view.phase.value)) {
      const colour = colourValue(mark.colour ?? view.colour);
      view.aura.fillStyle(colour, mark.alpha);
      const x = mark.x * radius;
      const y = mark.y * radius;
      const size = mark.size * radius;
      if (mark.shape === 'star') {
        view.aura.fillTriangle(x - size, y, x, y - size * 2.2, x + size, y);
        view.aura.fillTriangle(x - size, y, x, y + size * 2.2, x + size, y);
        view.aura.fillTriangle(x, y - size, x + size * 2.2, y, x, y + size);
        view.aura.fillTriangle(x, y - size, x - size * 2.2, y, x, y + size);
      } else {
        view.aura.fillCircle(x, y, size);
      }
    }
  }

  showStrike(strike: BrushState['strike'], missLabel: string, layout: TileLayout) {
    if (strike.count === this.shownStrikes) {
      return;
    }
    this.shownStrikes = strike.count;
    const at = (tile: Tile) => ({
      x: layout.left + (tile.x + 0.5) * layout.size,
      y: layout.top + (tile.y + 0.5) * layout.size,
    });
    for (const target of strike.targets) {
      const end = at(target);
      if (strike.ranged && strike.from) {
        const start = at(strike.from);
        const bolt = this.scene.add
          .circle(start.x, start.y, Math.max(2, layout.size * 0.08), BOLT_COLOR)
          .setDepth(POPUP_DEPTH);
        this.scene.tweens.add({
          targets: bolt,
          x: end.x,
          y: end.y,
          duration: BOLT_MILLISECONDS,
          ease: 'Quad.easeIn',
          onComplete: () => bolt.destroy(),
        });
      } else {
        const slash = this.scene.add.graphics().setDepth(POPUP_DEPTH);
        slash.lineStyle(Math.max(2, layout.size * 0.08), SLASH_COLOR, 1);
        slash.beginPath();
        slash.arc(end.x, end.y, layout.size * 0.42, -2.4, -0.7);
        slash.strokePath();
        this.scene.tweens.add({
          targets: slash,
          alpha: { from: 1, to: 0 },
          duration: SLASH_MILLISECONDS,
          onComplete: () => slash.destroy(),
        });
      }
    }
    for (const id of strike.misses) {
      const view = this.views.get(id);
      if (view) {
        this.popup(
          view.container.x,
          view.container.y - layout.size * 0.4,
          missLabel,
          layout.size,
          MISS_COLOR,
        );
      }
    }
  }

  private alert(state: GameState, fight: Fight, layout: TileLayout) {
    const began = !fight.exploring && this.exploringMap === fight.map;
    this.exploringMap = fight.exploring ? fight.map : null;
    if (!began) {
      return;
    }
    for (const fighter of fight.fighters) {
      const view = this.views.get(fighter.id);
      if (!view || foeMood(state, fight, fighter) !== 'attacking') {
        continue;
      }
      const mark = this.scene.add
        .text(view.container.x, view.container.y - layout.size * 0.6, '❗', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: `${Math.max(18, layout.size * 0.7)}px`,
          stroke: DAMAGE_STROKE,
          strokeThickness: 4,
        })
        .setOrigin(0.5, 1)
        .setDepth(POPUP_DEPTH)
        .setScale(0.3);
      this.scene.tweens.add({
        targets: mark,
        scale: 1,
        duration: ALERT_POP_MILLISECONDS,
        ease: 'Back.easeOut',
      });
      this.scene.tweens.add({
        targets: mark,
        alpha: 0,
        delay: CALLOUT_MILLISECONDS,
        duration: CALLOUT_FADE_MILLISECONDS,
        onComplete: () => mark.destroy(),
      });
    }
  }

  private announce(fight: Fight, layout: TileLayout) {
    const announced = fight.announced;
    if (!announced) {
      return;
    }
    const key = `${fight.round}|${fight.turn}|${announced.fighter}|${announced.skillName}`;
    const view = this.views.get(announced.fighter);
    if (key === this.announcedKey || !view) {
      return;
    }
    this.announcedKey = key;
    const from = { x: view.container.x, y: view.container.y };
    const to = {
      x: layout.left + (announced.target.x + 0.5) * layout.size,
      y: layout.top + (announced.target.y + 0.5) * layout.size,
    };
    const line = this.scene.add.graphics().setDepth(POPUP_DEPTH);
    line.lineStyle(Math.max(2, layout.size * 0.06), CALLOUT_LINE, 0.9);
    const steps = Math.max(
      1,
      Math.round(Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y) / (layout.size * 0.3)),
    );
    for (let step = 0; step < steps; step += 2) {
      const start = step / steps;
      const end = Math.min(1, (step + 1) / steps);
      line.lineBetween(
        from.x + (to.x - from.x) * start,
        from.y + (to.y - from.y) * start,
        from.x + (to.x - from.x) * end,
        from.y + (to.y - from.y) * end,
      );
    }
    line.strokeCircle(to.x, to.y, layout.size * 0.42);
    const callout = this.scene.add
      .text(from.x, from.y - layout.size * 0.95, `${announced.skillName}!`, {
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        fontSize: `${Math.max(14, layout.size * 0.42)}px`,
        color: CALLOUT_COLOR,
        stroke: DAMAGE_STROKE,
        strokeThickness: 5,
      })
      .setOrigin(0.5, 1)
      .setDepth(POPUP_DEPTH);
    this.scene.tweens.add({
      targets: [callout, line],
      alpha: 0,
      delay: CALLOUT_MILLISECONDS,
      duration: CALLOUT_FADE_MILLISECONDS,
      onComplete: () => {
        callout.destroy();
        line.destroy();
      },
    });
  }

  private popup(x: number, y: number, text: string, size: number, color = DAMAGE_COLOR) {
    const popup = this.scene.add
      .text(x, y, text, {
        fontFamily: 'system-ui, sans-serif',
        fontStyle: 'bold',
        fontSize: `${Math.max(12, size * 0.45)}px`,
        color,
        stroke: DAMAGE_STROKE,
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(POPUP_DEPTH);
    this.scene.tweens.add({
      targets: popup,
      y: y - size * 0.9,
      alpha: { from: 1, to: 0 },
      duration: POPUP_MILLISECONDS,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });
  }

  private syncFighter(
    state: GameState,
    fight: Fight,
    fighter: Fighter,
    layout: TileLayout,
    current: boolean,
    stunned: boolean,
  ) {
    const view = this.views.get(fighter.id) ?? this.create(fighter, layout);
    const character =
      fighter.source.kind === 'character' ? state.characters[fighter.source.id] : undefined;
    const template =
      fighter.source.kind === 'monster' ? state.monsters[fighter.source.template] : undefined;
    const look = character ? lookOf(character) : (template?.look ?? null);
    const label = character
      ? initialsOf(lookOf(character))
      : foeLabel(template?.look ?? FOE_LOOK, fighter.name);
    const portrait = character
      ? portraitOf(lookOf(character), character.name, false)
      : template
        ? portraitOf(template.look ?? FOE_LOOK, template.id, true)
        : null;
    const style = look
      ? `${look.icon}|${look.colour}|${look.frame}|${look.effect}|${JSON.stringify(portrait)}|${label}`
      : '';
    if (view.label.text !== label) {
      view.label.setText(label);
    }
    const health = fighterHealth(state, fighter);
    const down = isDown(state, fighter);
    const share = health.most === 0 ? 0 : health.current / health.most;
    this.placing = layout;
    const target = this.center(fighter, layout);
    const goal = this.tileCentre(fighter);
    const tileKey = `${fighter.tile.x},${fighter.tile.y}`;
    const layoutKey = `${layout.size}`;
    const offset = `${layout.left}|${layout.top}`;
    const relaid = view.layout !== layoutKey;
    if (view.tile !== '' && view.tile !== tileKey) {
      this.walkTo(view, state, fight, fighter, goal);
    } else if (!this.scene.tweens.isTweening(view.walk)) {
      view.at.x = goal.x;
      view.at.y = goal.y;
    }
    this.place(view);
    const hurt = !Number.isNaN(view.health) && health.current < view.health;
    if (
      relaid ||
      hurt ||
      down !== view.down ||
      fighter.facing !== view.facing ||
      stunned !== view.stunned ||
      style !== view.style ||
      Number.isNaN(view.health) ||
      view.health !== health.current
    ) {
      const scaled = { ...layout, size: layout.size * fighterSize(fighter) };
      this.paint(view, fighter, scaled, down, share, stunned, look, portrait);
    }
    if (!Number.isNaN(view.health) && health.current > view.health) {
      this.popup(
        target.x,
        target.y - layout.size * 0.4,
        `+${health.current - view.health}`,
        layout.size,
        HEAL_COLOR,
      );
    }
    if (hurt) {
      this.popup(
        target.x,
        target.y - layout.size * 0.4,
        `−${view.health - health.current}`,
        layout.size,
      );
      view.body.setAlpha(0.2);
      this.scene.tweens.add({ targets: view.body, alpha: 1, duration: FLASH_MILLISECONDS * 2 });
      this.scene.tweens.add({
        targets: view.nudge,
        x: 0.08,
        duration: FLASH_MILLISECONDS / 2,
        yoyo: true,
        repeat: 1,
        onUpdate: () => this.place(view),
      });
    }
    view.container.setAlpha(down ? DOWN_ALPHA : 1);
    view.container.setDepth(down ? DOWN_DEPTH : DEPTH);
    view.glow.setVisible(current && !down);
    view.marker.setVisible(current && !down);
    if (current && !down) {
      view.bob.resume();
    } else {
      view.bob.pause();
    }
    if (current && !down) {
      view.pulse.resume();
    } else {
      view.pulse.pause();
    }
    view.offset = offset;
    view.layout = layoutKey;
    view.health = health.current;
    view.down = down;
    view.facing = fighter.facing;
    const mood = foeMood(state, fight, fighter);
    const states = [
      ...(mood ? [MOOD_ICONS[mood]] : []),
      ...fighterStates(fight, fighter).map((each) => STATE_ICONS[each]),
    ].join('');
    if (states !== view.states || relaid) {
      const size = layout.size * fighterSize(fighter);
      view.badges
        .setText(states)
        .setFontSize(Math.max(14, size * (mood ? 0.4 : 0.26)))
        .setPosition(0, -size * 0.5);
      view.states = states;
    }
    view.stunned = stunned;
    view.style = style;
    view.current = current;
    view.tile = tileKey;
  }
}
