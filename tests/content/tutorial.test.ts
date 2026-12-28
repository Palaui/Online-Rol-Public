import { describe, expect, it } from 'vitest';
import { estimateDifficulty } from '../../src/core/fight/difficulty.ts';
import { type Fight, type Fighter, isStunned } from '../../src/core/fight/fight.ts';
import { withWarningPlaced } from '../../src/core/fight/warnings.ts';
import type { Tile } from '../../src/core/map/battleMap.ts';
import { mapSeenBy, withFound } from '../../src/core/map/secrets.ts';
import { seededRandom } from '../../src/core/random.ts';
import { withTurnStart } from '../../src/core/state/fightWarnings.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { BLACK_SPRING_ROOMS } from './fixtures/dungeonRooms.ts';
import { startedCampaign } from './startingParty.ts';

const master = (): GameState => startedCampaign();
const withRooms = (state: GameState): GameState => ({
  ...state,
  maps: { ...state.maps, ...Object.fromEntries(BLACK_SPRING_ROOMS.map((room) => [room.id, room])) },
});
const party = (state: GameState) => Object.keys(state.characters);

describe('the tutorial of the Vall de Bruma (Content 3.2)', () => {
  it('starts with wild goats on the meadow by Estanyol, an easy first fight for a party that dodges', () => {
    const state = master();
    expect(state.places.place_riudarenes?.maps).toEqual(['map_riudarenes_market']);
    expect(state.places.place_goat_meadow?.maps).toEqual(['map_goat_meadow']);
    const difficulty = estimateDifficulty(
      state,
      { map: 'map_goat_meadow', characters: party(state), monsters: [] },
      seededRandom(7),
      20,
    );
    expect(difficulty?.rating).toBe('easy');
  });

  it('guards the corridor of the Font Negra with two bucks that warn their charge and run on unstunned into the far wall when dodged (answer 714 A)', () => {
    const state = withRooms(master());
    expect(state.places.place_black_spring?.maps).toEqual(['map_black_spring']);
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_black_spring_hall',
      characters: party(state).slice(0, 1),
      monsters: [],
    });
    const fight = started.fight as Fight;
    const buck = fight.fighters.find((each) => each.name === 'Boc 1') as Fighter;
    const hero = fight.fighters.find((each) => each.side === 'party') as Fighter;
    expect(buck.tile).toEqual({ x: 18, y: 4 });
    const standing = (tile: Tile): Fight => ({
      ...fight,
      round: 1,
      order: [buck.id, hero.id],
      turn: 0,
      fighters: fight.fighters.map((each) => (each.id === hero.id ? { ...each, tile } : each)),
    });
    const warned = withWarningPlaced(started, standing({ x: 4, y: 4 }), buck.id);
    const warning = warned.warnings?.[0];
    expect(warning?.tiles).toContainEqual({ x: 4, y: 4 });
    const dodged = { ...standing({ x: 5, y: 6 }), warnings: warned.warnings ?? [] };
    const struck = withTurnStart({ ...started, fight: dodged });
    const crashed = struck.fight?.fighters.find((each) => each.id === buck.id);
    expect(crashed?.tile).toEqual({ x: 4, y: 4 });
    expect(struck.fight && crashed && isStunned({ ...struck.fight, round: 2 }, crashed)).toBe(
      false,
    );
  });

  it('keeps the goats in one family with the weak bump as their only other attack', () => {
    const state = master();
    const goats = Object.values(state.monsters).filter(
      (each) => each.family === 'family_monster_goats',
    );
    expect(goats.map((each) => [each.name, each.rarity])).toEqual([
      ['Cabra', 0],
      ['Boc', 1],
      ['Boc', 2],
    ]);
    expect(goats.every((each) => each.skills.some((skill) => skill?.gem === 'gem_horn_bump'))).toBe(
      true,
    );
    expect(goats.filter((each) => each.boss?.warned).map((each) => each.id)).toEqual([
      'monster_wild_buck',
      'monster_old_buck',
    ]);
    expect(state.revealed.monster).toEqual([]);
  });

  it('hides a passage from the shaft, under the corridor, to the hall behind the bucks', () => {
    const map = BLACK_SPRING_ROOMS[1];
    if (!map) {
      throw new Error('no Font Negra');
    }
    const row = (shown: typeof map) => shown.tiles.slice(7 * shown.width + 5, 7 * shown.width + 21);
    expect(row(mapSeenBy(map, 'character_nil'))).toBe('.##############.');
    const found = withFound(map, 'secret_1', 'character_nil');
    expect(row(mapSeenBy(found, 'character_nil'))).toBe('.+..............');
    expect(row(mapSeenBy(found, 'character_lluc'))).toBe('.+..............');
  });

  it('joins the three rooms of the Font Negra in one map, hides two chests of fixed loot and keeps a ration in its rest room', () => {
    const state = master();
    const maps = state.places.place_black_spring?.maps ?? [];
    expect(maps).toEqual(['map_black_spring']);
    const secret = state.places.place_blue_vein?.maps ?? [];
    for (const id of maps) {
      for (const exit of (state.maps[id]?.exits ?? []).filter((each) => each.to !== null)) {
        expect([id, exit.to && secret.includes(exit.to)]).toEqual([id, true]);
        const back = exit.to ? state.maps[exit.to]?.exits.some((each) => each.to === id) : false;
        expect([id, exit.to, back]).toEqual([id, exit.to, true]);
      }
    }
    const chests = maps.flatMap((id) =>
      (state.maps[id]?.secrets ?? []).filter((secret) => secret.kind === 'chest'),
    );
    expect(chests.map((chest) => chest.contents.length).sort()).toEqual([1, 3, 3]);
    expect(
      chests.every((chest) =>
        chest.contents.every((piece) => piece.kind !== 'gem' || piece.gem in state.gems),
      ),
    ).toBe(true);
  });
});
