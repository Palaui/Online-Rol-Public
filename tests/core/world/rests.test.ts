import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { healthOf } from '../../../src/core/character/health.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { LONG_REST_MINUTES, SHORT_REST_MINUTES } from '../../../src/core/world/rests.ts';
import { FIRST_MORNING } from '../../../src/core/world/travelTime.ts';

const hurt = (place: string): GameState => {
  const state = sampleCampaign();
  return {
    ...state,
    profile: 'master',
    journey: { ...state.journey, place },
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, each]) => [id, { ...each, wounds: 7 }]),
    ),
    gems: {
      ...state.gems,
      gem_skill_whirl: {
        ...(state.gems.gem_skill_whirl as GameState['gems'][string]),
        skill: {
          ...(state.gems.gem_skill_whirl as GameState['gems'][string]).skill,
          uses: 2,
          restoredBy: 'long',
        },
      },
      gem_skill_charge: {
        ...(state.gems.gem_skill_charge as GameState['gems'][string]),
        skill: {
          ...(state.gems.gem_skill_charge as GameState['gems'][string]).skill,
          uses: 1,
          restoredBy: 'short',
        },
      },
    },
    spentUses: { character_greta: { gem_skill_whirl: 2, gem_skill_charge: 1 } },
  };
};

const current = (state: GameState, id: string) => {
  const being = state.characters[id];
  return being ? healthOf(state, being) : undefined;
};

describe('rests (Mechanics 3.6)', () => {
  it('rests in a dungeon only in its rest room, once a visit, never a long rest there (Marc, after the videogame playtest)', () => {
    const hurtMore = hurt('place_black_spring');
    const greta = hurtMore.characters.character_greta;
    if (!greta) {
      throw new Error('no Greta');
    }
    const state = {
      ...hurtMore,
      characters: { ...hurtMore.characters, character_greta: { ...greta, wounds: 2 } },
    };
    const spring = state.maps.map_black_spring;
    if (!spring) {
      throw new Error('no Font Negra');
    }
    const withRoom = {
      ...state,
      maps: {
        ...state.maps,
        map_black_spring: { ...spring, rest: { x: 2, y: 2, width: 3, height: 3 } },
      },
    };
    const enter = (from: GameState) =>
      reduce(from, {
        type: 'startFight',
        map: 'map_black_spring',
        characters: ['character_greta'],
        monsters: [],
        exploring: true,
      });
    const exploring = enter(withRoom);
    const fighter = exploring.fight?.fighters.find((each) => each.side === 'party');
    const at = (tile: { x: number; y: number }) =>
      exploring.fight && fighter
        ? {
            ...exploring,
            fight: {
              ...exploring.fight,
              fighters: exploring.fight.fighters.map((each) =>
                each.id === fighter.id ? { ...each, tile } : each,
              ),
            },
          }
        : exploring;
    const outside = at({ x: 10, y: 10 });
    expect(reduce(outside, { type: 'rest', rest: 'short', force: false })).toBe(outside);
    const inside = at({ x: 3, y: 3 });
    const rested = reduce(inside, { type: 'rest', rest: 'short', force: false });
    expect(current(rested, 'character_greta')?.current).toBeGreaterThan(
      current(inside, 'character_greta')?.current ?? 0,
    );
    expect(reduce(rested, { type: 'rest', rest: 'short', force: false })).toBe(rested);
    expect(rested.restReport?.dungeon).toBe(true);
    expect(reduce(inside, { type: 'rest', rest: 'long', force: false })).toBe(inside);
    const { rest: _, ...plain } = spring;
    const vein = state.maps.map_blue_vein;
    if (!vein) {
      throw new Error('no Vena Blava');
    }
    const { rest: __, ...plainVein } = vein;
    const noRoom = enter({
      ...state,
      maps: { ...state.maps, map_black_spring: plain, map_blue_vein: plainVein },
    });
    const roomless =
      noRoom.fight && fighter
        ? {
            ...noRoom,
            fight: {
              ...noRoom.fight,
              fighters: noRoom.fight.fighters.map((each) =>
                each.id === fighter.id ? { ...each, tile: { x: 10, y: 10 } } : each,
              ),
            },
          }
        : noRoom;
    expect(reduce(roomless, { type: 'rest', rest: 'short', force: false })).not.toBe(roomless);
    const fighting = reduce(state, {
      type: 'startFight',
      map: 'map_black_spring',
      characters: ['character_greta'],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
    });
    expect(reduce(fighting, { type: 'rest', rest: 'short', force: false })).toBe(fighting);
  });

  it('heals half the most health on a short rest, once per place, in an hour', () => {
    const state = hurt('place_black_spring');
    const rested = reduce(state, { type: 'rest', rest: 'short', force: false });
    const laia = current(rested, 'character_greta');
    expect(laia?.current).toBe(
      Math.min(laia?.most ?? 0, (laia?.most ?? 0) - 7 + Math.ceil((laia?.most ?? 0) / 2)),
    );
    expect(rested.journey.time).toBe(FIRST_MORNING + SHORT_REST_MINUTES);
    expect(rested.journey.shortRests).toEqual(['place_black_spring']);
    expect(rested.spentUses.character_greta).toEqual({ gem_skill_whirl: 2 });
    expect(reduce(rested, { type: 'rest', rest: 'short', force: false })).toBe(rested);
  });

  it('heals everything and brings back every use on a long rest in a safe place, 13 hours on', () => {
    const state = hurt('place_riudarenes');
    const rested = reduce(state, { type: 'rest', rest: 'long', force: false });
    const laia = current(rested, 'character_greta');
    expect(laia?.current).toBe(laia?.most);
    expect(rested.journey.time).toBe(FIRST_MORNING + LONG_REST_MINUTES);
    expect(rested.spentUses.character_greta).toEqual({});
  });

  it('needs a safe place for a long rest unless the master forces it, and never during a fight', () => {
    const state = hurt('place_black_spring');
    expect(reduce(state, { type: 'rest', rest: 'long', force: false })).toBe(state);
    expect(reduce(state, { type: 'rest', rest: 'long', force: true }).journey.time).toBe(
      FIRST_MORNING + LONG_REST_MINUTES,
    );
    const shortened = reduce(state, { type: 'rest', rest: 'short', force: false });
    expect(
      reduce(
        { ...shortened, journey: { ...shortened.journey, place: 'place_riudarenes' } },
        {
          type: 'rest',
          rest: 'long',
          force: false,
        },
      ).journey.shortRests,
    ).toEqual([]);
    const fighting = reduce(state, {
      type: 'startFight',
      map: 'map_black_spring',
      characters: ['character_greta'],
      monsters: [],
    });
    expect(reduce(fighting, { type: 'rest', rest: 'short', force: false })).toBe(fighting);
    const player = { ...state, profile: 'player' as const };
    expect(reduce(player, { type: 'rest', rest: 'short', force: false })).toBe(player);
  });
});
