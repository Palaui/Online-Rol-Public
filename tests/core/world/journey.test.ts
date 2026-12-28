import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { withPlacesFound } from '../../../src/core/world/discovery.ts';
import { pathFromHere } from '../../../src/core/world/journey.ts';
import { FIRST_MORNING, MINUTES_PER_DAY } from '../../../src/core/world/travelTime.ts';
import { anchorPathsNear } from '../../../src/core/world/vein.ts';
import { testCampaign } from '../state/testCampaign.ts';

const master = (): GameState =>
  withPlacesFound({ ...sampleCampaign(), profile: 'master' }, [
    'place_old_mine',
    'place_southeast_pass',
  ]);

const known = (state: GameState) =>
  Object.values(state.places)
    .filter((place) => place.discovered)
    .map((place) => place.id)
    .sort();

describe('travelling (Mechanics 6.5)', () => {
  it('goes along a path from where the party is, counting its time and discovering the end', () => {
    const state = master();
    expect(pathFromHere(state, 'place_old_mine')).toBe('path_2');
    expect(pathFromHere(state, 'place_riudarenes')).toBeNull();
    const there = reduce(state, { type: 'travel', path: 'path_2' });
    expect(there.journey).toEqual({
      place: 'place_old_mine',
      time: FIRST_MORNING + 120,
      shortRests: [],
    });
    expect(there.places.place_old_mine?.discovered).toBe(true);
    expect(reduce(there, { type: 'travel', path: 'path_3' })).toBe(there);
  });

  it('starts knowing only Estanyol', () => {
    expect(known(sampleCampaign())).toEqual(['place_riudarenes']);
  });

  it('finds the places it passes near on the way, but not those off the roads', () => {
    const there = reduce(master(), { type: 'travel', path: 'path_2' });
    expect(known(there)).toContain('place_wayside_shrine');
    const pass = reduce(there, { type: 'travel', path: 'path_2' });
    const south = reduce(pass, { type: 'travel', path: 'path_3' });
    expect(known(south)).toEqual(expect.arrayContaining(['place_wayside_well', 'place_lake_mill']));
    expect(known(south)).toContain('place_bandit_hideout');
    const spring = reduce(withPlacesFound(master(), ['place_hermitage']), {
      type: 'travel',
      path: 'path_5',
    });
    expect(known(spring)).toContain('place_abandoned_farm');
    expect(known(spring)).not.toContain('place_blue_vein');
  });

  it('lets every other place be found by a quest, a person, a vein stone or a road passing near', () => {
    const state = sampleCampaign();
    const told = new Set([
      ...Object.values(state.quests).flatMap((quest) => quest.reveals),
      ...Object.values(state.maps).flatMap((map) =>
        map.people.flatMap((each) => each.reveals ?? []),
      ),
      ...Object.values(state.maps)
        .filter((map) => map.exits.some((exit) => exit.vein))
        .flatMap((map) => anchorPathsNear(state, map.id))
        .flatMap((id) => {
          const path = state.paths[id];
          return path ? [path.from, path.to] : [];
        }),
    ]);
    const onARoad = (id: string) =>
      Object.values(state.paths).some(
        (path) => !path.hidden && (path.from === id || path.to === id),
      );
    const lost = Object.keys(state.places).filter(
      (id) => id !== 'place_riudarenes' && !told.has(id) && !onARoad(id),
    );
    expect(lost).toEqual([]);
  });

  it('ends an exploration to travel, but waits until a fight is over', () => {
    const exploring = reduce(master(), {
      type: 'startFight',
      map: Object.keys(master().maps)[0] ?? '',
      characters: Object.keys(master().characters),
      monsters: [],
      exploring: true,
    });
    expect(exploring.fight).not.toBeNull();
    const gone = reduce(exploring, { type: 'travel', path: 'path_2' });
    expect(gone.fight).toBeNull();
    expect(gone.journey.place).not.toBe(exploring.journey.place);
    const fighting = reduce(exploring, { type: 'beginCombat' });
    expect(reduce(fighting, { type: 'travel', path: 'path_2' })).toBe(fighting);
  });

  it('can be skipped by the master, and players cannot move the party', () => {
    const moved = reduce(master(), { type: 'placeParty', place: 'place_southeast_pass' });
    expect(moved.journey).toMatchObject({
      place: 'place_southeast_pass',
      time: FIRST_MORNING,
      shortRests: [],
    });
    const player = sampleCampaign();
    expect(reduce(player, { type: 'travel', path: 'path_2' })).toBe(player);
  });

  it('starts nowhere on the first morning in saves from before it', () => {
    const { journey: _, ...old } = testCampaign();
    const restored = restoreState(JSON.stringify({ version: 19, state: old }));
    expect(restored?.journey).toEqual({ place: null, time: FIRST_MORNING, shortRests: [] });
  });

  it('turns the days of older saves into minutes, keeping the day the party was on', () => {
    const old = {
      ...testCampaign(),
      journey: { place: null, day: 3 },
      paths: { path_1: { id: 'path_1', from: 'a', to: 'b', days: 2, discovered: true } },
    };
    const restored = restoreState(JSON.stringify({ version: 22, state: old }));
    expect(restored?.journey.time).toBe(FIRST_MORNING + 2 * MINUTES_PER_DAY);
    expect(restored?.paths.path_1?.minutes).toBe(2 * MINUTES_PER_DAY);
  });
});
