import { describe, expect, it } from 'vitest';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import {
  runningStep,
  type Scene,
  sceneFits,
  stagedScene,
} from '../../../src/core/scenes/scenes.ts';
import { PARTY, shouted, withParty } from '../../../src/core/scenes/stage.ts';
import { frameAt, timelineOf } from '../../../src/core/scenes/stageTimeline.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...startedCampaign(), profile: 'master' });

const square: Scene = {
  id: 'scene_test_square',
  place: 'place_old_bridge',
  start: 'arrive',
  repeatable: false,
  vendors: [],
  stage: {
    map: 'map_riudarenes_market',
    cast: [{ id: 'actor_tomas', name: 'Tomàs, el pastor' }],
  },
  steps: [
    {
      id: 'arrive',
      text: 'En Tomàs arriba corrent a la plaça.',
      next: 'ask',
      beats: [
        { kind: 'appear', who: 'actor_tomas', at: { x: 5, y: 10 } },
        { kind: 'walk', who: 'actor_tomas', to: { x: 9, y: 10 } },
        { kind: 'gesture', who: 'actor_tomas', gesture: 'alert' },
      ],
    },
    {
      id: 'ask',
      text: 'Demana ajuda.',
      next: null,
      beats: [
        { kind: 'say', who: 'actor_tomas', text: 'Ajudeu-me, les cabres!' },
        { kind: 'wait', seconds: 1 },
        { kind: 'leave', who: 'actor_tomas' },
      ],
    },
  ],
};

describe('a staged scene (answers 909 A to 911 A)', () => {
  it('fits only with a known map, known actors and walkable squares', () => {
    const state = master();
    expect(sceneFits(state, square)).toBe(true);
    const lost = { ...square, stage: { map: 'map_nowhere', cast: [] } };
    expect(sceneFits(state, lost)).toBe(false);
    const stranger = square.steps.map((step) => ({
      ...step,
      beats: [{ kind: 'leave' as const, who: 'actor_nobody' }],
    }));
    expect(sceneFits(state, { ...square, steps: stranger })).toBe(false);
  });

  it('keeps where everyone stands before and after each step, for every device alike', () => {
    const started = play(
      master(),
      { type: 'saveScene', scene: square },
      { type: 'startScene', scene: square.id },
    );
    expect(stagedScene(started)?.id).toBe(square.id);
    const first = started.sceneRun?.stage;
    expect(first?.before.actor_tomas?.shown).toBe(false);
    expect(first?.after.actor_tomas).toEqual({ tile: { x: 9, y: 10 }, shown: true });
    expect(first?.after.person_mayor?.shown).toBe(true);
    const next = play(started, { type: 'sceneNext' });
    expect(runningStep(next)?.id).toBe('ask');
    expect(next.sceneRun?.stage?.before).toEqual(first?.after);
    expect(next.sceneRun?.stage?.after.actor_tomas?.shown).toBe(false);
    expect(isGameState(next)).toBe(true);
  });

  it('plays its beats one after another: appear, walk square by square, gesture, say', () => {
    const state = master();
    const map = state.maps.map_riudarenes_market;
    if (!map) {
      throw new Error('no market');
    }
    const started = play(
      state,
      { type: 'saveScene', scene: square },
      { type: 'startScene', scene: square.id },
    );
    const run = started.sceneRun?.stage;
    const beats = square.steps[0]?.beats ?? [];
    const timeline = timelineOf(map, run?.before ?? {}, beats);
    expect(frameAt(timeline, 0).actors.actor_tomas?.alpha).toBe(0);
    expect(frameAt(timeline, 400).actors.actor_tomas).toEqual({ at: { x: 5, y: 10 }, alpha: 1 });
    const walking = frameAt(timeline, 400 + 480).actors.actor_tomas?.at;
    expect(walking?.x).toBeGreaterThan(5);
    expect(walking?.x).toBeLessThan(9);
    const end = frameAt(timeline, timeline.length);
    expect(end.actors.actor_tomas?.at).toEqual({ x: 9, y: 10 });
    expect(end.done).toBe(true);
    expect(frameAt(timeline, timeline.length - 100).gesture?.gesture).toBe('alert');
    const said = timelineOf(map, run?.after ?? {}, square.steps[1]?.beats ?? []);
    expect(frameAt(said, 10).said?.text).toBe('Ajudeu-me, les cabres!');
    expect(frameAt(said, said.length).actors.actor_tomas?.alpha).toBe(0);
  });
});

const quarry: Scene = {
  id: 'scene_test_quarry',
  place: 'place_old_bridge',
  start: 'fall',
  repeatable: false,
  vendors: [],
  stage: {
    map: 'map_riudarenes_market',
    cast: [{ id: 'actor_goat', name: 'Cabra', monster: 'monster_wild_goat' }],
  },
  steps: [
    {
      id: 'fall',
      text: 'Una roca cau.',
      next: null,
      beats: [
        { kind: 'appear', who: 'character_nil', at: { x: 5, y: 10 } },
        { kind: 'appear', who: 'actor_goat', at: { x: 7, y: 10 } },
        { kind: 'camera', at: { x: 9, y: 9 }, zoom: 1.5 },
        { kind: 'effect', effect: 'dust', at: { x: 9.5, y: 9.5 }, seconds: 2 },
        {
          kind: 'place',
          id: 'decor_test_rock',
          piece: 'basic-rubble-stone-pile-4x3',
          at: { x: 9.5, y: 9.5 },
        },
        { kind: 'wait', seconds: 1 },
        { kind: 'remove', id: 'decor_test_rock' },
      ],
    },
  ],
};

describe('scenery, effects and the camera in a staged scene (answer 911 A)', () => {
  it('lets the party, monsters and the map’s decor take part, and the scenery stays', () => {
    const state = master();
    expect(sceneFits(state, quarry)).toBe(true);
    const unknown = {
      ...quarry,
      stage: { ...quarry.stage, cast: [{ id: 'actor_x', name: 'X', monster: 'monster_none' }] },
    } as Scene;
    expect(sceneFits(state, unknown)).toBe(false);
    const placing = quarry.steps.map((step) => ({
      ...step,
      beats: (step.beats ?? []).slice(0, 5),
    }));
    const placed = play(
      state,
      { type: 'saveScene', scene: { ...quarry, steps: placing } },
      { type: 'startScene', scene: quarry.id },
    );
    expect(
      placed.maps.map_riudarenes_market?.decor?.some((each) => each.id === 'decor_test_rock'),
    ).toBe(true);
    expect(placed.sceneRun?.stage?.after.character_nil?.shown).toBe(true);
    const ended = play(placed, { type: 'sceneNext' });
    expect(ended.sceneRun).toBeNull();
    expect(
      ended.maps.map_riudarenes_market?.decor?.some((each) => each.id === 'decor_test_rock'),
    ).toBe(true);
    const removed = play(
      ended,
      {
        type: 'saveScene',
        scene: { ...quarry, id: 'scene_test_quarry_two', place: 'place_goat_meadow' },
      },
      { type: 'startScene', scene: 'scene_test_quarry_two' },
    );
    expect(
      removed.maps.map_riudarenes_market?.decor?.some((each) => each.id === 'decor_test_rock'),
    ).toBe(false);
    expect(removed.sceneRun?.stage?.removed?.map((each) => each.id)).toEqual(['decor_test_rock']);
  });

  it('shows a placed piece only from its beat, an effect while it lasts and follows the camera', () => {
    const state = master();
    const map = state.maps.map_riudarenes_market;
    if (!map) {
      throw new Error('no market');
    }
    const timeline = timelineOf(map, {}, quarry.steps[0]?.beats ?? []);
    const start = frameAt(timeline, 100);
    expect(start.unplaced).toEqual(['decor_test_rock']);
    expect(start.unremoved).toEqual(['decor_test_rock']);
    const falling = frameAt(timeline, 1800);
    expect(falling.look).toEqual({ at: { x: 9, y: 9 }, zoom: 1.5 });
    expect(falling.effects.map((each) => each.effect)).toEqual(['dust']);
    expect(falling.unplaced).toEqual([]);
    expect(falling.unremoved).toEqual(['decor_test_rock']);
    const end = frameAt(timeline, timeline.length);
    expect(end.effects).toEqual([]);
    expect(end.unremoved).toEqual([]);
    expect(end.done).toBe(true);
  });
});

describe('the whole party in a staged scene (answer 912 A)', () => {
  it('appears and walks together, each on a free square, and never speaks', () => {
    const state = master();
    const map = state.maps.map_riudarenes_market;
    if (!map) {
      throw new Error('no market');
    }
    const party = Object.keys(state.characters);
    const beats = withParty(
      map,
      [
        { kind: 'appear', who: PARTY, at: { x: 5, y: 10 } },
        { kind: 'walk', who: PARTY, to: { x: 9, y: 10 } },
      ],
      party,
    );
    expect(beats).toHaveLength(party.length * 2);
    const timeline = timelineOf(map, {}, beats);
    const walking = frameAt(timeline, 400 + 300);
    const moved = party.filter((id) => (walking.actors[id]?.at.x ?? 0) > 5);
    expect(moved.length).toBeGreaterThan(1);
    const end = frameAt(timeline, timeline.length);
    const spots = party.map((id) => `${end.actors[id]?.at.x},${end.actors[id]?.at.y}`);
    expect(new Set(spots).size).toBe(party.length);
    const talking = {
      ...square,
      steps: [
        {
          id: 'arrive',
          text: 'Parla.',
          next: null,
          beats: [{ kind: 'say' as const, who: PARTY, text: 'Hola' }],
        },
      ],
    };
    expect(sceneFits(state, talking)).toBe(false);
  });
});

describe('a shout gets a spiky bubble (answer 924 A)', () => {
  it('reads a line ending in an exclamation as a shout', () => {
    expect(shouted('Prou! Un per un!')).toBe(true);
    expect(shouted('Sou un parell de gamarussos! ')).toBe(true);
    expect(shouted('Dorm, afeblit, al fons del llac.')).toBe(false);
    expect(shouted('Hi ha algú?')).toBe(false);
  });
});

describe('the whole party shows up in a scene', () => {
  it('gives every character a square of their own, never on a person of the map', () => {
    const map = startedCampaign().maps.map_riudarenes_market;
    const person = map?.people[0];
    if (!map || !person) {
      throw new Error('no market');
    }
    const party = ['one', 'two', 'three', 'four', 'five', 'six'];
    const beats = withParty(map, [{ kind: 'appear', who: PARTY, at: person.tile }], party);
    const squares = beats.flatMap((beat) =>
      beat.kind === 'appear' ? [`${beat.at.x},${beat.at.y}`] : [],
    );
    expect(new Set(squares).size).toBe(party.length);
    expect(squares).not.toContain(`${person.tile.x},${person.tile.y}`);
  });
});

describe('the camera stays where things happen', () => {
  it('does not follow someone walking out of the scene', () => {
    const map = startedCampaign().maps.map_riudarenes_market;
    const [speaker, leaver] = map?.people ?? [];
    if (!map || !speaker || !leaver) {
      throw new Error('no market');
    }
    const before = {
      [speaker.id]: { tile: speaker.tile, shown: true },
      [leaver.id]: { tile: leaver.tile, shown: true },
    };
    const timeline = timelineOf(map, before, [
      { kind: 'say', who: speaker.id, text: 'Adéu.' },
      { kind: 'walk', who: leaver.id, to: { x: 25, y: 31 } },
      { kind: 'leave', who: leaver.id },
    ]);
    expect(frameAt(timeline, timeline.length).focus).toBe(speaker.id);
  });
});
