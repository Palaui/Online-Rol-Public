import { describe, expect, it } from 'vitest';
import { withExplored } from '../../../src/core/map/fog.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { placeFacts } from '../../../src/core/world/placeFacts.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function place(state: GameState, id: string) {
  const found = state.places[id];
  if (!found) {
    throw new Error(`no ${id}`);
  }
  return found;
}

describe('what a place shows on the world map (answer 393 A)', () => {
  it('counts the people and shops of its maps, and is new until the party has been there', () => {
    const state = startedCampaign();
    const village = placeFacts(state, place(state, 'place_riudarenes'));
    expect(village.people).toBeGreaterThan(0);
    expect(village.shops).toBeGreaterThan(0);
    expect(village.unexplored).toBe(false);
    const market = state.maps.map_riudarenes_market;
    if (!market) {
      throw new Error('no market');
    }
    const away = { ...state, journey: { ...state.journey, place: null } };
    const explored = {
      ...away,
      maps: { ...away.maps, [market.id]: withExplored(market, new Set([0])) },
    };
    expect(placeFacts(explored, place(explored, 'place_riudarenes')).unexplored).toBe(false);
    const talked = {
      ...away,
      journey: { ...away.journey, talked: [`${market.id}/person_shepherd`] },
    };
    expect(placeFacts(talked, place(talked, 'place_riudarenes')).unexplored).toBe(false);
    expect(placeFacts(away, place(away, 'place_riudarenes')).unexplored).toBe(true);
    const back = { ...away, progress: { ...away.progress, visited: ['place_riudarenes'] } };
    expect(placeFacts(back, place(back, 'place_riudarenes')).unexplored).toBe(false);
  });

  it('is done once completed, and counts chests found but not opened', () => {
    const state = startedCampaign();
    const spring = state.maps.map_black_spring;
    const chest = spring?.secrets.find((secret) => secret.kind === 'chest');
    if (!spring || !chest) {
      throw new Error('no chest');
    }
    const found: GameState = {
      ...state,
      progress: { ...state.progress, completedPlaces: ['place_black_spring'] },
      maps: {
        ...state.maps,
        [spring.id]: { ...spring, found: { ...spring.found, [chest.id]: ['character_nil'] } },
      },
    };
    const facts = placeFacts(found, place(found, 'place_black_spring'));
    expect(facts.completed).toBe(true);
    expect(facts.chests).toBe(1);
    const opened: GameState = {
      ...found,
      maps: {
        ...found.maps,
        [spring.id]: { ...(found.maps[spring.id] ?? spring), sprung: [chest.id] },
      },
    };
    expect(placeFacts(opened, place(opened, 'place_black_spring')).chests).toBe(0);
  });
});
