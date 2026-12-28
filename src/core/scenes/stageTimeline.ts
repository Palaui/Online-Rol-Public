import type { BattleMap, Tile } from '../map/battleMap.ts';
import { stepsBetween } from '../map/pathing.ts';
import type { Beat, Gesture, Spot, StageEffect, StagePlaces } from './stage.ts';

const STAGE_STEP_MILLISECONDS = 320;
const FADE_MILLISECONDS = 400;
const GESTURE_MILLISECONDS = 1000;
const SAY_BASE_MILLISECONDS = 900;
const SAY_MILLISECONDS_PER_LETTER = 45;
const SHORTEST_SAY_MILLISECONDS = 1800;
const LONGEST_SAY_MILLISECONDS = 6000;
const EFFECT_MILLISECONDS = 1200;
const CAMERA_MILLISECONDS = 900;

export type Point = Spot;

export interface ActorFrame {
  readonly at: Point;
  readonly alpha: number;
}

export interface EffectFrame {
  readonly effect: StageEffect;
  readonly at: Point;
  readonly share: number;
}

export interface StageFrame {
  readonly actors: Readonly<Record<string, ActorFrame>>;
  readonly said: { readonly who: string; readonly text: string } | null;
  readonly gesture: {
    readonly who: string;
    readonly gesture: Gesture;
    readonly share: number;
  } | null;
  readonly focus: string | null;
  readonly look: { readonly at: Point; readonly zoom: number } | null;
  readonly effects: readonly EffectFrame[];
  readonly unplaced: readonly string[];
  readonly unremoved: readonly string[];
  readonly done: boolean;
}

interface Timed {
  readonly beat: Beat;
  readonly start: number;
  readonly length: number;
  readonly path: readonly Tile[];
  readonly framed: boolean;
}

export interface Timeline {
  readonly before: StagePlaces;
  readonly beats: readonly Timed[];
  readonly length: number;
}

function sayLength(text: string): number {
  return Math.min(
    LONGEST_SAY_MILLISECONDS,
    Math.max(
      SHORTEST_SAY_MILLISECONDS,
      SAY_BASE_MILLISECONDS + text.length * SAY_MILLISECONDS_PER_LETTER,
    ),
  );
}

function lengthOf(beat: Beat, path: readonly Tile[]): number {
  switch (beat.kind) {
    case 'walk':
      return Math.max(0, path.length - 1) * STAGE_STEP_MILLISECONDS;
    case 'appear':
    case 'leave':
      return FADE_MILLISECONDS;
    case 'say':
      return sayLength(beat.text);
    case 'gesture':
      return GESTURE_MILLISECONDS;
    case 'wait':
      return beat.seconds * 1000;
    case 'effect':
      return beat.seconds === undefined ? EFFECT_MILLISECONDS : beat.seconds * 1000;
    case 'camera':
      return CAMERA_MILLISECONDS;
    case 'place':
    case 'remove':
      return 0;
  }
}

function framed(beat: Beat, later: readonly Beat[]): boolean {
  if (beat.kind === 'leave') {
    return false;
  }
  return !(
    beat.kind === 'walk' && later.some((each) => each.kind === 'leave' && each.who === beat.who)
  );
}

export function timelineOf(map: BattleMap, before: StagePlaces, beats: readonly Beat[]): Timeline {
  const timed: Timed[] = [];
  const places: Record<string, { tile: Tile; shown: boolean }> = { ...before };
  let clock = 0;
  for (const beat of beats) {
    let path: readonly Tile[] = [];
    if (beat.kind === 'walk') {
      const standing = places[beat.who];
      path = standing ? [standing.tile, ...stepsBetween(map, standing.tile, beat.to)] : [];
      if (standing) {
        places[beat.who] = { ...standing, tile: beat.to };
      }
    } else if (beat.kind === 'appear') {
      places[beat.who] = { tile: beat.at, shown: true };
    } else if (beat.kind === 'leave') {
      const standing = places[beat.who];
      if (standing) {
        places[beat.who] = { ...standing, shown: false };
      }
    }
    const length = lengthOf(beat, path);
    const previous = timed.at(-1);
    const start = 'together' in beat && beat.together && previous ? previous.start : clock;
    timed.push({ beat, start, length, path, framed: framed(beat, beats.slice(timed.length + 1)) });
    clock = beat.kind === 'effect' ? clock : Math.max(clock, start + length);
  }
  const ends = timed.map((each) => each.start + each.length);
  return { before, beats: timed, length: Math.max(clock, ...ends) };
}

function along(path: readonly Tile[], share: number): Point {
  const last = path.length - 1;
  if (last <= 0) {
    return path[0] ?? { x: 0, y: 0 };
  }
  const position = Math.min(last, Math.max(0, share * last));
  const index = Math.min(last - 1, Math.floor(position));
  const from = path[index] as Tile;
  const to = path[index + 1] as Tile;
  const part = position - index;
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
}

interface Building {
  readonly actors: Record<string, ActorFrame>;
  said: StageFrame['said'];
  gesture: StageFrame['gesture'];
  focus: string | null;
  look: StageFrame['look'];
  readonly effects: EffectFrame[];
}

function actorBeat(frame: Building, timed: Timed, share: number, running: boolean): void {
  const { beat, path } = timed;
  if (!('who' in beat)) {
    return;
  }
  frame.said = null;
  if (timed.framed) {
    frame.focus = beat.who;
    frame.look = null;
  }
  const actor = frame.actors[beat.who] ?? { at: { x: 0, y: 0 }, alpha: 0 };
  switch (beat.kind) {
    case 'walk':
      frame.actors[beat.who] = { ...actor, at: along(path, share) };
      break;
    case 'appear':
      frame.actors[beat.who] = { at: beat.at, alpha: share };
      break;
    case 'leave':
      frame.actors[beat.who] = { ...actor, alpha: 1 - share };
      break;
    case 'say':
      frame.said = { who: beat.who, text: beat.text };
      break;
    case 'gesture':
      frame.gesture = running ? { who: beat.who, gesture: beat.gesture, share } : frame.gesture;
      break;
  }
}

export function frameAt(timeline: Timeline, milliseconds: number): StageFrame {
  const frame: Building = {
    actors: Object.fromEntries(
      Object.entries(timeline.before).map(([id, standing]) => [
        id,
        { at: standing.tile, alpha: standing.shown ? 1 : 0 },
      ]),
    ),
    said: null,
    gesture: null,
    focus: null,
    look: null,
    effects: [],
  };
  const unplaced: string[] = [];
  const unremoved: string[] = [];
  for (const timed of timeline.beats) {
    const { beat, start, length } = timed;
    const reached = milliseconds >= start;
    const share = length === 0 ? 1 : Math.min(1, Math.max(0, (milliseconds - start) / length));
    const running = reached && milliseconds < start + length;
    if (beat.kind === 'place' || beat.kind === 'remove') {
      if (!reached) {
        (beat.kind === 'place' ? unplaced : unremoved).push(beat.id);
      }
      continue;
    }
    if (!reached || beat.kind === 'wait') {
      continue;
    }
    if (beat.kind === 'effect') {
      if (running) {
        frame.effects.push({ effect: beat.effect, at: beat.at, share });
      }
      continue;
    }
    if (beat.kind === 'camera') {
      frame.look = { at: beat.at, zoom: beat.zoom ?? 1 };
      frame.focus = null;
      continue;
    }
    actorBeat(frame, timed, share, running);
  }
  return {
    actors: frame.actors,
    said: frame.said,
    gesture: frame.gesture,
    focus: frame.focus,
    look: frame.look,
    effects: frame.effects,
    unplaced,
    unremoved,
    done: milliseconds >= timeline.length,
  };
}
