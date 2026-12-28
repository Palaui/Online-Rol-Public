import { type BattleMap, canWalk, type Tile, terrainAt } from '../map/battleMap.ts';
import { DECOR_LAYERS, type DecorLayer, type DecorPiece, decorOf } from '../map/decor.ts';
import { LONGEST_SAYING } from '../map/people.ts';
import type { GameState } from '../state/gameState.ts';

export const GESTURES = ['alert', 'question', 'anger'] as const;
export type Gesture = (typeof GESTURES)[number];

export const EFFECTS = ['dust', 'sparkle', 'glow', 'fire', 'splash'] as const;
export type StageEffect = (typeof EFFECTS)[number];

export interface StageActor {
  readonly id: string;
  readonly name: string;
  readonly at?: Tile;
  readonly monster?: string;
}

export interface Stage {
  readonly map: string;
  readonly cast: readonly StageActor[];
}

export interface Spot {
  readonly x: number;
  readonly y: number;
}

export const PARTY = 'party';

export function shouted(text: string): boolean {
  return /!\s*$/.test(text);
}

export type Beat =
  | { readonly kind: 'walk'; readonly who: string; readonly to: Tile; readonly together?: boolean }
  | { readonly kind: 'say'; readonly who: string; readonly text: string }
  | {
      readonly kind: 'appear';
      readonly who: string;
      readonly at: Tile;
      readonly together?: boolean;
    }
  | { readonly kind: 'leave'; readonly who: string; readonly together?: boolean }
  | {
      readonly kind: 'gesture';
      readonly who: string;
      readonly gesture: Gesture;
      readonly together?: boolean;
    }
  | { readonly kind: 'wait'; readonly seconds: number }
  | {
      readonly kind: 'place';
      readonly id: string;
      readonly piece: string;
      readonly at: Spot;
      readonly scale?: number;
      readonly angle?: number;
      readonly layer?: DecorLayer;
    }
  | { readonly kind: 'remove'; readonly id: string }
  | {
      readonly kind: 'effect';
      readonly effect: StageEffect;
      readonly at: Spot;
      readonly seconds?: number;
    }
  | { readonly kind: 'camera'; readonly at: Spot; readonly zoom?: number };

export interface Standing {
  readonly tile: Tile;
  readonly shown: boolean;
}

export type StagePlaces = Readonly<Record<string, Standing>>;

export interface StageRun {
  readonly before: StagePlaces;
  readonly after: StagePlaces;
  readonly removed?: readonly DecorPiece[];
}

export const MOST_BEATS = 40;
export const MOST_CAST = 16;
export const LONGEST_WAIT_SECONDS = 10;
const LONGEST_EFFECT_SECONDS = 6;
const SMALLEST_ZOOM = 0.3;
const LARGEST_ZOOM = 3;
const BEAT_KINDS: readonly Beat['kind'][] = [
  'walk',
  'say',
  'appear',
  'leave',
  'gesture',
  'wait',
  'place',
  'remove',
  'effect',
  'camera',
];

export function stageMap(state: GameState, stage: Stage | undefined): BattleMap | undefined {
  return stage ? state.maps[stage.map] : undefined;
}

export function startingPlaces(state: GameState, map: BattleMap, stage: Stage): StagePlaces {
  const hidden = { tile: { x: 0, y: 0 }, shown: false };
  const exploring = state.fight?.map === map.id ? state.fight.fighters : [];
  const standing = (id: string): Standing => {
    const fighter = exploring.find(
      (each) => each.source.kind === 'character' && each.source.id === id,
    );
    return fighter ? { tile: fighter.tile, shown: true } : hidden;
  };
  return {
    ...Object.fromEntries(Object.keys(state.characters).map((id) => [id, standing(id)])),
    ...Object.fromEntries(
      map.people.map((person) => [person.id, { tile: person.tile, shown: true }]),
    ),
    ...Object.fromEntries(
      stage.cast.map((actor) => [actor.id, actor.at ? { tile: actor.at, shown: true } : hidden]),
    ),
  };
}

export function placesAfter(places: StagePlaces, beats: readonly Beat[]): StagePlaces {
  const now: Record<string, Standing> = { ...places };
  for (const beat of beats) {
    if (beat.kind === 'appear') {
      now[beat.who] = { tile: beat.at, shown: true };
      continue;
    }
    if (beat.kind !== 'walk' && beat.kind !== 'leave') {
      continue;
    }
    const standing = now[beat.who];
    if (standing && beat.kind === 'walk') {
      now[beat.who] = { ...standing, tile: beat.to };
    } else if (standing) {
      now[beat.who] = { ...standing, shown: false };
    }
  }
  return now;
}

export function placedPiece(beat: Extract<Beat, { kind: 'place' }>): DecorPiece {
  return {
    id: beat.id,
    piece: beat.piece,
    centreX: beat.at.x,
    centreY: beat.at.y,
    angle: beat.angle ?? 0,
    scale: beat.scale ?? 1,
    flip: false,
    layer: beat.layer ?? 'object',
  };
}

export function withScenery(
  map: BattleMap,
  beats: readonly Beat[],
): { readonly map: BattleMap; readonly removed: readonly DecorPiece[] } {
  if (!beats.some((beat) => beat.kind === 'place' || beat.kind === 'remove')) {
    return { map, removed: [] };
  }
  const removed: DecorPiece[] = [];
  let decor = [...decorOf(map)];
  for (const beat of beats) {
    if (beat.kind === 'place') {
      decor = [...decor.filter((each) => each.id !== beat.id), placedPiece(beat)];
    } else if (beat.kind === 'remove') {
      removed.push(...decor.filter((each) => each.id === beat.id));
      decor = decor.filter((each) => each.id !== beat.id);
    }
  }
  return { map: { ...map, decor }, removed };
}

const PARTY_REACH = 3;
const PARTY_SPOTS: readonly Tile[] = Array.from(
  { length: (PARTY_REACH * 2 + 1) ** 2 },
  (_, index) => ({
    x: (index % (PARTY_REACH * 2 + 1)) - PARTY_REACH,
    y: Math.floor(index / (PARTY_REACH * 2 + 1)) - PARTY_REACH,
  }),
).sort(
  (a, b) =>
    Math.abs(a.x) + Math.abs(a.y) * 1.5 - (Math.abs(b.x) + Math.abs(b.y) * 1.5) ||
    b.y - a.y ||
    b.x - a.x,
);

function partyTiles(map: BattleMap, at: Tile, count: number): Tile[] {
  const taken = new Set(map.people.map((person) => `${person.tile.x},${person.tile.y}`));
  const open = PARTY_SPOTS.map((spot) => ({ x: at.x + spot.x, y: at.y + spot.y })).filter(
    (tile) => walkable(map, tile) && !taken.has(`${tile.x},${tile.y}`),
  );
  return Array.from({ length: count }, (_, index) => open[index] ?? at);
}

export function withParty(
  map: BattleMap,
  beats: readonly Beat[],
  party: readonly string[],
): readonly Beat[] {
  if (!beats.some((beat) => 'who' in beat && beat.who === PARTY)) {
    return beats;
  }
  return beats.flatMap((beat): Beat[] => {
    if (!('who' in beat) || beat.who !== PARTY) {
      return [beat];
    }
    const spots =
      beat.kind === 'walk' || beat.kind === 'appear'
        ? partyTiles(map, beat.kind === 'walk' ? beat.to : beat.at, party.length)
        : [];
    return party.map((who, index): Beat => {
      const together = index > 0 || (beat.kind !== 'say' && beat.together === true);
      const spot = spots[index] ?? { x: 0, y: 0 };
      if (beat.kind === 'walk') {
        return { kind: 'walk', who, to: spot, together };
      }
      if (beat.kind === 'appear') {
        return { kind: 'appear', who, at: spot, together };
      }
      if (beat.kind === 'leave') {
        return { kind: 'leave', who, together };
      }
      return beat.kind === 'gesture'
        ? { kind: 'gesture', who, gesture: beat.gesture, together }
        : beat;
    });
  });
}

function walkable(map: BattleMap, tile: Tile): boolean {
  return (
    Number.isInteger(tile.x) && Number.isInteger(tile.y) && canWalk(terrainAt(map, tile) ?? null)
  );
}

function inside(map: BattleMap, spot: Spot): boolean {
  return spot.x >= 0 && spot.y >= 0 && spot.x <= map.width && spot.y <= map.height;
}

export function stageFits(state: GameState, stage: Stage): boolean {
  const map = state.maps[stage.map];
  const ids = stage.cast.map((actor) => actor.id);
  return (
    map !== undefined &&
    stage.cast.length <= MOST_CAST &&
    new Set(ids).size === ids.length &&
    stage.cast.every(
      (actor) =>
        actor.name.trim().length > 0 &&
        !map.people.some((person) => person.id === actor.id) &&
        !(actor.id in state.characters) &&
        (actor.monster === undefined || actor.monster in state.monsters) &&
        (actor.at === undefined || walkable(map, actor.at)),
    )
  );
}

function sceneryFits(map: BattleMap, beat: Beat): boolean | null {
  switch (beat.kind) {
    case 'wait':
      return beat.seconds > 0 && beat.seconds <= LONGEST_WAIT_SECONDS;
    case 'place':
      return (
        beat.id.trim().length > 0 &&
        beat.piece.trim().length > 0 &&
        inside(map, beat.at) &&
        (beat.layer === undefined || DECOR_LAYERS.includes(beat.layer))
      );
    case 'remove':
      return beat.id.trim().length > 0;
    case 'effect':
      return (
        EFFECTS.includes(beat.effect) &&
        inside(map, beat.at) &&
        (beat.seconds === undefined || (beat.seconds > 0 && beat.seconds <= LONGEST_EFFECT_SECONDS))
      );
    case 'camera':
      return (
        inside(map, beat.at) &&
        (beat.zoom === undefined || (beat.zoom >= SMALLEST_ZOOM && beat.zoom <= LARGEST_ZOOM))
      );
    default:
      return null;
  }
}

function actorBeatFits(map: BattleMap, beat: Beat): boolean {
  switch (beat.kind) {
    case 'walk':
      return walkable(map, beat.to);
    case 'appear':
      return walkable(map, beat.at);
    case 'say':
      return (
        beat.who !== PARTY && beat.text.trim().length > 0 && beat.text.length <= LONGEST_SAYING
      );
    case 'gesture':
      return GESTURES.includes(beat.gesture);
    default:
      return true;
  }
}

export function beatsFit(
  state: GameState,
  stage: Stage | undefined,
  beats: readonly Beat[],
): boolean {
  const map = stageMap(state, stage);
  if (!stage || !map) {
    return false;
  }
  const actors = new Set([
    PARTY,
    ...Object.keys(state.characters),
    ...map.people.map((person) => person.id),
    ...stage.cast.map((actor) => actor.id),
  ]);
  return (
    beats.length <= MOST_BEATS &&
    beats.every((beat) => {
      if (!BEAT_KINDS.includes(beat.kind)) {
        return false;
      }
      const scenery = sceneryFits(map, beat);
      if (scenery !== null) {
        return scenery;
      }
      return 'who' in beat && actors.has(beat.who) && actorBeatFits(map, beat);
    })
  );
}
