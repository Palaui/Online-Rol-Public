import { describe, expect, it } from 'vitest';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { CHEST_SLOTS, chestReachable } from '../../../src/core/state/partyChest.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const gem = (id: string): Piece => ({ kind: 'gem', gem: id });

function exploring(map: string, bank: (Piece | null)[]): GameState {
  const base = startedCampaign();
  const nil = base.characters.character_nil as Character;
  const ready = { ...base, characters: { ...base.characters, character_nil: { ...nil, bank } } };
  const there = reduce(ready, {
    type: 'startFight',
    map,
    characters: ['character_nil'],
    monsters: [],
    exploring: true,
  });
  return { ...there, profile: 'player', selected: 'character_nil' };
}

describe('the party chest in the Racó (answer 444 A)', () => {
  it('starts empty and keeps what any character leaves, for the whole party', () => {
    const state = exploring(VEIN_HOME, [gem('gem_dust_green'), { kind: 'device', copies: 2 }]);
    expect(state.chest).toEqual(Array(CHEST_SLOTS).fill(null));
    expect(chestReachable(state)).toBe(true);
    const stowed = reduce(state, { type: 'stowInChest', character: 'character_nil', index: 0 });
    expect(stowed.chest[0]).toEqual(gem('gem_dust_green'));
    expect(stowed.characters.character_nil?.bank[0]).toBeNull();
    expect(stowed.log.at(-1)?.kind).toBe('chest_stowed');
    expect(reduce(stowed, { type: 'stowInChest', character: 'character_nil', index: 1 })).toBe(
      stowed,
    );
    const taken = reduce(stowed, { type: 'takeFromChest', character: 'character_nil', index: 0 });
    expect(taken.characters.character_nil?.bank[0]).toEqual(gem('gem_dust_green'));
    expect(taken.log.at(-1)?.kind).toBe('chest_unstowed');
  });

  it('only opens while the party is in the Racó', () => {
    const away = exploring('map_riudarenes_market', [gem('gem_dust_green')]);
    expect(chestReachable(away)).toBe(false);
    expect(reduce(away, { type: 'stowInChest', character: 'character_nil', index: 0 })).toBe(away);
    const full = {
      ...exploring(VEIN_HOME, [gem('gem_dust_green')]),
      chest: Array(CHEST_SLOTS).fill(gem('gem_dust_blue')),
    };
    expect(reduce(full, { type: 'stowInChest', character: 'character_nil', index: 0 })).toBe(full);
  });

  it('is given, empty, to campaigns saved before', () => {
    const { chest: _, ...old } = startedCampaign();
    const restored = restoreState(JSON.stringify({ version: 65, state: old }));
    expect(restored?.chest).toEqual(Array(CHEST_SLOTS).fill(null));
    const state = exploring(VEIN_HOME, [gem('gem_dust_green')]);
    expect(restoreState(serializeState(state))?.chest).toEqual(state.chest);
  });
});
