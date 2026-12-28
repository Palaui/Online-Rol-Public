import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { fightMaps, placeCompleted } from '../../../src/core/world/progress.ts';

const EXTRA_MAPS = ['map_bat_cave', 'map_old_mine', 'map_old_mine_lake'];

const master = (): GameState => {
  const state = sampleCampaign();
  const place = state.places.place_black_spring;
  return {
    ...state,
    profile: 'master',
    places: place
      ? { ...state.places, [place.id]: { ...place, maps: [...place.maps, ...EXTRA_MAPS] } }
      : state.places,
  };
};
const spring = (state: GameState) => {
  const place = state.places.place_black_spring;
  if (!place) {
    throw new Error('no Font Negra');
  }
  return place;
};

describe('dungeon progress (Mechanics 6.7)', () => {
  it('wins a map when a fight on it ends with every foe down, not an exploration', () => {
    const started = reduce(master(), {
      type: 'startFight',
      map: 'map_black_spring',
      characters: ['character_greta'],
      monsters: [],
    });
    const fight = started.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const end = { type: 'endFight', pieces: [], rolls: [] } as const;
    expect(reduce(started, end).progress.wonMaps).toEqual([]);
    const beaten: GameState = {
      ...started,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'party' ? each : { ...each, wounds: 99 },
        ),
      },
    };
    const won = reduce(beaten, end);
    expect(won.progress.wonMaps).toEqual(['map_black_spring']);
    expect(placeCompleted(won, spring(won))).toBe(false);
    const all = EXTRA_MAPS.reduce(
      (current, map) => reduce(current, { type: 'markMapWon', map, won: true }),
      won,
    );
    expect(placeCompleted(all, spring(all))).toBe(true);
    const exploring = reduce(master(), {
      type: 'startFight',
      map: 'map_black_spring',
      characters: ['character_greta'],
      monsters: [],
      exploring: true,
    });
    expect(reduce(exploring, end).progress.wonMaps).toEqual([]);
  });

  it('lets the master mark maps won and places completed, or take it back', () => {
    let state = reduce(master(), {
      type: 'markPlaceCompleted',
      place: 'place_black_spring',
      completed: true,
    });
    expect(placeCompleted(state, spring(state))).toBe(true);
    state = reduce(state, {
      type: 'markPlaceCompleted',
      place: 'place_black_spring',
      completed: false,
    });
    expect(placeCompleted(state, spring(state))).toBe(false);
    state = reduce(state, { type: 'markMapWon', map: 'map_black_spring', won: true });
    expect(placeCompleted(state, spring(state))).toBe(false);
    const player = { ...state, profile: 'player' as const };
    expect(reduce(player, { type: 'markMapWon', map: 'map_black_spring', won: false })).toBe(
      player,
    );
  });
});

describe('a place with maps behind exits (Mechanics 6.7)', () => {
  it('counts the maps reached through exits that belong to no place, like the mine’s lake', () => {
    const state = sampleCampaign();
    const mine = state.places.place_old_mine;
    if (!mine) {
      throw new Error('no mine');
    }
    const won = (maps: readonly string[]): GameState => ({
      ...state,
      progress: { ...state.progress, wonMaps: maps },
    });
    expect(placeCompleted(won(['map_old_mine']), mine)).toBe(false);
    expect(placeCompleted(won(['map_old_mine', 'map_old_mine_lake']), mine)).toBe(true);
    const spring = state.places.place_black_spring;
    expect(spring && placeCompleted(won(['map_black_spring']), spring)).toBe(true);
  });

  it('still counts a dungeon boss’s map once the boss has boss rules (Marc, 2026-11-03)', () => {
    const state = sampleCampaign();
    const mine = state.places.place_old_mine;
    const engolidor = state.monsters.monster_engolidor;
    if (!mine || !engolidor) {
      throw new Error('no mine');
    }
    const ruled: GameState = {
      ...state,
      monsters: { ...state.monsters, [engolidor.id]: { ...engolidor, boss: { flying: true } } },
      progress: { ...state.progress, wonMaps: ['map_old_mine'] },
    };
    expect(fightMaps(ruled, mine)).toContain('map_old_mine_lake');
    expect(placeCompleted(ruled, mine)).toBe(false);
  });

  it('leaves out a map whose only foes are guild mission targets', () => {
    const state = sampleCampaign();
    const place = state.places.place_old_mine;
    if (!place || !state.maps.map_mill_fields) {
      throw new Error('no mill');
    }
    const joined = { ...place, maps: [...place.maps, 'map_mill_fields'] };
    expect(fightMaps(state, joined)).not.toContain('map_mill_fields');
  });
});
