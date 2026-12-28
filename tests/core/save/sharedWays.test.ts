import { describe, expect, it } from 'vitest';
import { foundBy, withFound } from '../../../src/core/map/secrets.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('older saves share the secret ways already found (#857)', () => {
  it('opens a door and a chest one character found for the whole party (chests: videogame playtest, Nil could not open the Font Negra chest Greta found)', () => {
    const state = startedCampaign();
    const spring = state.maps.map_black_spring;
    const door = spring?.secrets.find((each) => each.kind === 'door');
    const chest = spring?.secrets.find((each) => each.kind === 'chest');
    if (!spring || !door || !chest) {
      throw new Error('no Font Negra secrets');
    }
    const old: GameState = {
      ...state,
      maps: {
        ...state.maps,
        map_black_spring: {
          ...spring,
          found: { [door.id]: ['character_nil'], [chest.id]: ['character_nil'] },
        },
      },
    };
    const restored = restoreState(JSON.stringify({ version: 68, state: old }));
    const map = restored?.maps.map_black_spring;
    expect(map && foundBy(map, door.id, 'character_lluc')).toBe(true);
    expect(map && foundBy(map, chest.id, 'character_lluc')).toBe(true);
  });
});

describe('a chest found by one character (videogame playtest)', () => {
  it('can be opened by anyone in the party from then on', () => {
    const spring = startedCampaign().maps.map_black_spring;
    const chest = spring?.secrets.find((each) => each.kind === 'chest');
    if (!spring || !chest) {
      throw new Error('no Font Negra chest');
    }
    const found = withFound(spring, chest.id, 'character_greta');
    expect(foundBy(found, chest.id, 'character_nil')).toBe(true);
  });
});
