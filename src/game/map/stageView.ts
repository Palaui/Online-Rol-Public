import type Phaser from 'phaser';
import { type Fight, type Fighter, WAITING_FOR_INITIATIVE } from '../../core/fight/fight.ts';
import { type BattleMap, type Facing, facingToward } from '../../core/map/battleMap.ts';
import { type DecorPiece, decorOf } from '../../core/map/decor.ts';
import type { Person } from '../../core/map/people.ts';
import { speakerPortrait } from '../../core/scenes/sceneFaces.ts';
import { runningStep, type Scene, stagedScene } from '../../core/scenes/scenes.ts';
import { type Gesture, type StageActor, withParty } from '../../core/scenes/stage.ts';
import {
  type EffectFrame,
  frameAt,
  type Point,
  type StageFrame,
  type Timeline,
  timelineOf,
} from '../../core/scenes/stageTimeline.ts';
import type { GameState } from '../../core/state/gameState.ts';
import { SpeechBubble } from './speechBubble.ts';
import type { TileLayout } from './terrainPainter.ts';

const BUBBLE_DEPTH = 60;
const EFFECT_DEPTH = 59;
const GESTURE_SIZE_SHARE = 0.7;
const SHOWN_ALPHA = 0.5;
const GESTURE_MARKS: Readonly<Record<Gesture, string>> = {
  alert: '❗',
  question: '❓',
  anger: '💢',
};
const DUST = 0xc9b48f;
const SPARKLE = 0xfff3b0;
const GLOW = 0x8fe3d0;
const FLAME = 0xf6a531;
const FLAME_CORE = 0xfff0a8;
const WATER = 0x9fd4f0;
const PUFFS = 7;
const STARS = 9;

export interface StagedSight {
  readonly scene: Scene;
  readonly map: BattleMap;
  readonly frame: StageFrame;
  readonly removed: readonly DecorPiece[];
}

function tokenActor(state: GameState, scene: Scene, id: string): StageActor | 'character' | null {
  if (id in state.characters) {
    return 'character';
  }
  const actor = scene.stage?.cast.find((each) => each.id === id);
  return actor?.monster ? actor : null;
}

export class StageView {
  private key = '';
  private started = 0;
  private skips = 0;
  private timeline: Timeline | null = null;
  private scene = '';
  private lastLook: { readonly at: Point; readonly zoom: number } | null = null;
  private readonly facings = new Map<string, { at: Point; facing: Facing }>();
  private readonly bubble: SpeechBubble;
  private readonly mark: Phaser.GameObjects.Text;
  private readonly effects: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.bubble = new SpeechBubble(scene, BUBBLE_DEPTH);
    this.mark = scene.add
      .text(0, 0, '', { padding: { x: 6, y: 10 } })
      .setOrigin(0.5, 1)
      .setDepth(BUBBLE_DEPTH)
      .setVisible(false);
    this.effects = scene.add.graphics().setDepth(EFFECT_DEPTH);
  }

  sight(state: GameState, now: number, skips = this.skips): StagedSight | null {
    const scene = stagedScene(state);
    const run = state.sceneRun;
    const map = scene?.stage ? state.maps[scene.stage.map] : undefined;
    if (!scene || !run?.stage || !map) {
      this.key = '';
      this.scene = '';
      this.lastLook = null;
      this.timeline = null;
      this.facings.clear();
      return null;
    }
    if (scene.id !== this.scene) {
      this.scene = scene.id;
      this.lastLook = null;
    }
    const key = `${scene.id}|${run.step}`;
    if (key !== this.key || !this.timeline) {
      this.key = key;
      this.started = now;
      this.skips = skips;
      const beats = withParty(map, runningStep(state)?.beats ?? [], Object.keys(state.characters));
      this.timeline = timelineOf(map, run.stage.before, beats);
    }
    if (skips !== this.skips) {
      this.skips = skips;
      this.started = Math.min(this.started, now - this.timeline.length);
    }
    return {
      scene,
      map,
      frame: frameAt(this.timeline, now - this.started),
      removed: run.stage.removed ?? [],
    };
  }

  scenery(sight: StagedSight): BattleMap {
    const { map, frame, removed } = sight;
    if (frame.unplaced.length === 0 && frame.unremoved.length === 0) {
      return map;
    }
    const kept = removed.filter((piece) => frame.unremoved.includes(piece.id));
    const decor = [...decorOf(map).filter((piece) => !frame.unplaced.includes(piece.id)), ...kept];
    return { ...map, decor };
  }

  people(state: GameState, sight: StagedSight): Person[] {
    const { scene, map, frame } = sight;
    const shown = (id: string) => (frame.actors[id]?.alpha ?? 0) >= SHOWN_ALPHA;
    const placed = (id: string, home: Point): Point => frame.actors[id]?.at ?? home;
    const residents = map.people
      .filter((person) => frame.actors[person.id] === undefined || shown(person.id))
      .map((person) => ({ ...person, tile: placed(person.id, person.tile) }));
    const cast = (scene.stage?.cast ?? [])
      .filter((actor) => !actor.monster && shown(actor.id))
      .map(
        (actor): Person => ({
          id: actor.id,
          name: actor.name,
          tile: placed(actor.id, actor.at ?? { x: 0, y: 0 }),
          note: '',
          healPrice: 0,
          unfixes: false,
          portrait: speakerPortrait(state, scene, actor.name),
        }),
      );
    return [...residents, ...cast];
  }

  private facingOf(id: string, at: Point): Facing {
    const known = this.facings.get(id);
    const moved = known && (known.at.x !== at.x || known.at.y !== at.y);
    const facing = known
      ? moved
        ? facingToward(known.at, at, known.facing)
        : known.facing
      : 'down';
    this.facings.set(id, { at, facing });
    return facing;
  }

  fight(state: GameState, sight: StagedSight): Fight {
    const { scene, map, frame } = sight;
    const fighters = Object.entries(frame.actors).flatMap(([id, actor]): Fighter[] => {
      const kind = actor.alpha >= SHOWN_ALPHA ? tokenActor(state, scene, id) : null;
      if (!kind) {
        return [];
      }
      const tile = { x: Math.round(actor.at.x), y: Math.round(actor.at.y) };
      const monster = kind === 'character' ? undefined : state.monsters[kind.monster ?? ''];
      return [
        {
          id: `stage_${id}`,
          name: kind === 'character' ? (state.characters[id]?.name ?? id) : kind.name,
          side: kind === 'character' ? 'party' : 'foes',
          source:
            kind === 'character'
              ? { kind: 'character', id }
              : { kind: 'monster', template: kind.monster ?? '' },
          tile,
          facing: this.facingOf(id, tile),
          wounds: 0,
          initiative: 0,
          moved: 0,
          acted: false,
          cooldowns: {},
          stunnedRound: 0,
          ...(monster && monster.size > 1 ? { size: monster.size } : {}),
        },
      ];
    });
    return {
      map: map.id,
      round: 1,
      fighters,
      surprise: [],
      order: [],
      turn: WAITING_FOR_INITIATIVE,
      defeated: [],
      exploring: false,
      staged: true,
    };
  }

  paint(sight: StagedSight | null, layout: TileLayout): void {
    const seen = (who: string | undefined) => (sight?.frame.actors[who ?? '']?.alpha ?? 0) > 0;
    const said = seen(sight?.frame.said?.who) ? sight?.frame.said : null;
    const gesture = seen(sight?.frame.gesture?.who) ? sight?.frame.gesture : null;
    const { size, left, top } = layout;
    const above = (who: string) => {
      const at = sight?.frame.actors[who]?.at ?? { x: 0, y: 0 };
      return { x: left + (at.x + 0.5) * size, y: top + at.y * size };
    };
    if (said) {
      const spot = above(said.who);
      this.bubble.show(said, { x: spot.x, y: spot.y - size * 0.1 }, size);
    } else {
      this.bubble.hide();
    }
    if (gesture) {
      const spot = above(gesture.who);
      const lift = Math.sin(Math.min(1, gesture.share * 3) * Math.PI * 0.5) * size * 0.25;
      this.mark
        .setText(GESTURE_MARKS[gesture.gesture])
        .setFontSize(size * GESTURE_SIZE_SHARE)
        .setPosition(spot.x, spot.y - lift)
        .setVisible(true);
    } else {
      this.mark.setVisible(false);
    }
    this.effects.clear();
    for (const effect of sight?.frame.effects ?? []) {
      this.paintEffect(effect, layout);
    }
  }

  clear(): void {
    this.bubble.hide();
    this.mark.setVisible(false);
    this.effects.clear();
  }

  private paintEffect(effect: EffectFrame, layout: TileLayout): void {
    const { size, left, top } = layout;
    const x = left + effect.at.x * size;
    const y = top + effect.at.y * size;
    const fade = 1 - effect.share;
    const graphics = this.effects;
    switch (effect.effect) {
      case 'dust':
        for (let puff = 0; puff < PUFFS; puff += 1) {
          const angle = (puff / PUFFS) * Math.PI * 2;
          const reach = size * (0.2 + effect.share * 1.1);
          graphics.fillStyle(DUST, 0.55 * fade);
          graphics.fillCircle(
            x + Math.cos(angle) * reach,
            y + Math.sin(angle) * reach * 0.6,
            size * (0.25 + effect.share * 0.45),
          );
        }
        graphics.fillStyle(DUST, 0.5 * fade);
        graphics.fillCircle(x, y, size * (0.5 + effect.share * 0.5));
        break;
      case 'sparkle':
        for (let star = 0; star < STARS; star += 1) {
          const angle = (star / STARS) * Math.PI * 2 + effect.share * 3;
          const reach = size * (0.3 + 0.5 * Math.sin(effect.share * Math.PI + star));
          const twinkle = 0.5 + 0.5 * Math.sin(effect.share * 20 + star * 2);
          graphics.fillStyle(SPARKLE, twinkle * fade);
          graphics.fillCircle(
            x + Math.cos(angle) * reach,
            y + Math.sin(angle) * reach,
            size * 0.06,
          );
        }
        break;
      case 'glow': {
        const pulse = Math.sin(effect.share * Math.PI);
        for (let ring = 3; ring >= 1; ring -= 1) {
          graphics.fillStyle(GLOW, 0.18 * pulse);
          graphics.fillCircle(x, y, size * ring * 0.45);
        }
        break;
      }
      case 'fire': {
        const rise = Math.min(1, effect.share * 4);
        for (let flame = 0; flame < 5; flame += 1) {
          const flicker = 0.75 + 0.25 * Math.sin(effect.share * 40 + flame * 1.7);
          graphics.fillStyle(FLAME, 0.75 * rise);
          graphics.fillEllipse(
            x + (flame - 2) * size * 0.08,
            y - size * 0.12 * flicker,
            size * 0.16,
            size * 0.36 * flicker * rise,
          );
        }
        graphics.fillStyle(FLAME_CORE, 0.85 * rise);
        graphics.fillEllipse(x, y - size * 0.05, size * 0.14, size * 0.22 * rise);
        break;
      }
      case 'splash':
        for (let ring = 0; ring < 3; ring += 1) {
          const grow = Math.max(0, effect.share - ring * 0.15);
          graphics.lineStyle(Math.max(1, size * 0.05), WATER, 0.8 * (1 - grow));
          graphics.strokeEllipse(x, y, size * (0.3 + grow * 1.6), size * (0.18 + grow * 0.9));
        }
        break;
    }
  }

  look(sight: StagedSight): { readonly at: Point; readonly zoom: number } | null {
    const { frame } = sight;
    const focused = frame.focus ? frame.actors[frame.focus] : undefined;
    const at = focused && focused.alpha > 0 ? focused.at : undefined;
    const zoom = this.lastLook?.zoom ?? 1;
    const look = frame.look ?? (at ? { at: { x: at.x + 0.5, y: at.y + 0.5 }, zoom } : null);
    this.lastLook = look ?? this.lastLook;
    return this.lastLook;
  }

  playing(sight: StagedSight | null): boolean {
    return sight !== null && !sight.frame.done;
  }
}
