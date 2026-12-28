import { describe, expect, it } from 'vitest';
import { forgedWeapon } from '../../../src/core/gems/merging.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const DUST = { kind: 'gem', gem: 'gem_dust_green' } as const;

function sword(state: GameState, socketed: boolean): Piece {
  const weapon = state.weapons.weapon_short_sword;
  if (!weapon) {
    throw new Error('no sword');
  }
  const made = forgedWeapon(weapon);
  return socketed
    ? {
        ...made,
        gems: [
          { kind: 'gem', gem: 'gem_weapon_keen_edge' },
          { kind: 'gem', gem: 'gem_weapon_steel_tip' },
        ],
      }
    : made;
}

function holding(piece: Piece, more: (Piece | null)[] = []): GameState {
  const base = startedCampaign();
  const nil = base.characters.character_nil as Character;
  return {
    ...base,
    profile: 'master',
    devices: [3],
    characters: { ...base.characters, character_nil: { ...nil, bank: [piece, null, ...more] } },
  };
}

const slot = { character: 'character_nil', area: 'bank' as const, index: 0 };

describe('pieces and people that kept losing data (review)', () => {
  it('dismantles a weapon with its own gems, but not one holding gems put in by hand', () => {
    const plain = holding(sword(startedCampaign(), false));
    expect(reduce(plain, { type: 'dismantle', slot }).characters.character_nil?.bank[0]).toEqual(
      DUST,
    );
    const socketed = holding(sword(startedCampaign(), true));
    expect(reduce(socketed, { type: 'dismantle', slot })).toBe(socketed);
  });

  it('raises a weapon only when the gems put in by hand fit in the new one', () => {
    const state = holding(sword(startedCampaign(), true), [DUST, DUST]);
    const blade = reduce(state, { type: 'tierUp', slot, into: 'weapon_duel_blade_green' });
    const raised = blade.characters.character_nil?.bank[0];
    expect(raised?.kind === 'weapon' && raised.weapon).toBe('weapon_duel_blade_green');
    expect(
      raised?.kind === 'weapon' &&
        raised.gems.filter((gem) => gem?.gem === 'gem_weapon_steel_tip').length,
    ).toBe(1);
    expect(reduce(state, { type: 'tierUp', slot, into: 'weapon_master_sword_green' })).toBe(state);
  });

  it('keeps people’s topics, sayings and hours through the map JSON', () => {
    const market = startedCampaign().maps.map_riudarenes_market;
    if (!market) {
      throw new Error('no market');
    }
    const written = readMapText(mapToText(market));
    if (typeof written === 'string') {
      throw new Error(written);
    }
    const back = mapFromText('map_copy', written);
    const stranger = back.people.find((person) => person.name === 'Martina, la forastera');
    expect(stranger?.topics?.length).toBe(3);
    expect(stranger?.hours).toBe('night');
    const shepherd = back.people.find((person) => person.name === 'Tomàs, el pastor');
    expect(shepherd?.waits).toBeDefined();
    expect(shepherd?.reveals).toEqual(['place_shepherd_fold']);
  });

  it('lets the master take back what a person said', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const said = reduce(base, {
      type: 'sayNow',
      map: 'map_riudarenes_market',
      person: 'person_1',
      line: 'Avui no hi ha joies.',
    });
    const back = reduce(said, {
      type: 'sayNow',
      map: 'map_riudarenes_market',
      person: 'person_1',
      line: '',
    });
    expect(back.voices['map_riudarenes_market/person_1']).toEqual({ shown: true });
    expect(back.log.length).toBe(said.log.length);
  });

  it('forgets a removed person’s voice and a deleted map’s road rest', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const said = reduce(base, {
      type: 'sayNow',
      map: 'map_riudarenes_market',
      person: 'person_1',
      line: 'Adéu.',
    });
    const gone = reduce(said, {
      type: 'removePerson',
      map: 'map_riudarenes_market',
      person: 'person_1',
    });
    expect(gone.voices['map_riudarenes_market/person_1']).toBeUndefined();
    const met = { ...base, progress: { ...base.progress, roadMet: { map_goat_meadow: 1 } } };
    const deleted = reduce(met, { type: 'deleteMap', map: 'map_goat_meadow' });
    expect(deleted.progress.roadMet).toEqual({});
  });
});
