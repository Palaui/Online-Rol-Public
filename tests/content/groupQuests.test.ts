import { describe, expect, it } from 'vitest';
import { OLD_PEOPLE_NOTES } from '../../src/content/groupNotes.ts';
import { withNewContent } from '../../src/content/newContent.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';

const MARKET = 'map_riudarenes_market';
const NEW_QUESTS = ['quest_mine_riches', 'quest_foreman_book', 'quest_weavers_door'];

function older(): GameState {
  const state = sampleCampaign();
  const market = state.maps[MARKET];
  const hermitage = state.maps.map_hermitage;
  if (!market || !hermitage) {
    throw new Error('missing maps');
  }
  const quests = Object.fromEntries(
    Object.entries(state.quests)
      .filter(([id]) => !NEW_QUESTS.includes(id))
      .map(([id, { reputation: _, ...quest }]) => [id, quest]),
  );
  return {
    ...state,
    quests,
    maps: {
      ...state.maps,
      [MARKET]: {
        ...market,
        people: market.people
          .filter((person) => person.id !== 'person_order_agent')
          .map((person) =>
            person.id === 'person_mayor'
              ? { ...person, note: OLD_PEOPLE_NOTES.person_mayor ?? '' }
              : person,
          ),
      },
      map_hermitage: {
        ...hermitage,
        people: hermitage.people.map((person) => ({
          ...person,
          note: OLD_PEOPLE_NOTES.map_hermitage ?? '',
        })),
      },
    },
  };
}

describe('the groups in the valley (Content 2.0)', () => {
  it('gives each group someone and a quest, and the master a main quest to the Weavers’ door', () => {
    const state = sampleCampaign();
    expect(state.quests.quest_mine_riches?.reputation).toEqual({ order: 10, rupture: -5 });
    expect(state.quests.quest_foreman_book?.reputation).toEqual({ rupture: 10, order: -10 });
    expect(state.quests.quest_reed_beds?.reputation).toEqual({ balance: 10, vein: 5 });
    expect(state.quests.quest_weavers_door?.giver).toBeNull();
    const oriol = state.maps[MARKET]?.people.find((person) => person.id === 'person_order_agent');
    const taken = state.maps[MARKET]?.people.filter(
      (person) => person.tile.x === oriol?.tile.x && person.tile.y === oriol?.tile.y,
    );
    expect(taken).toHaveLength(1);
    expect(
      state.maps[MARKET]?.vendors.some((vendor) => vendor.tile.x === 11 && vendor.tile.y === 5),
    ).toBe(false);
  });

  it('brings the new people, quests, reputation and notes to campaigns from before', () => {
    const upgraded = withNewContent(older());
    for (const id of NEW_QUESTS) {
      expect(id in upgraded.quests).toBe(true);
    }
    expect(upgraded.quests.quest_letter?.reputation).toEqual({ balance: 5 });
    const market = upgraded.maps[MARKET];
    expect(market?.people.some((person) => person.id === 'person_order_agent')).toBe(true);
    expect(market?.people.find((person) => person.id === 'person_mayor')?.note).toContain('Oriol');
    expect(upgraded.maps.map_hermitage?.people[0]?.note).toContain('Equilibri');
    expect(withNewContent(upgraded).quests).toEqual(upgraded.quests);
  });

  it('keeps a note the master already rewrote', () => {
    const state = older();
    const hermitage = state.maps.map_hermitage;
    if (!hermitage) {
      throw new Error('no hermitage');
    }
    const own: GameState = {
      ...state,
      maps: {
        ...state.maps,
        map_hermitage: {
          ...hermitage,
          people: hermitage.people.map((person) => ({ ...person, note: 'La meva nota' })),
        },
      },
    };
    expect(withNewContent(own).maps.map_hermitage?.people[0]?.note).toBe('La meva nota');
  });
});
