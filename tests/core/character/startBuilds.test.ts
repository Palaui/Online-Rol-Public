import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { buildChoice, isFragile, START_ROLES } from '../../../src/core/character/startBuilds.ts';
import { characterStats } from '../../../src/core/character/stats.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign as startedCampaignForKit } from '../../content/startingParty.ts';

const STEADY = 'gem_passive_steady_hand';
const HEART = 'gem_passive_brave_heart';

function chosen(state: GameState, passives: readonly (string | null)[], weapon: number): Character {
  const next = reduce(state, {
    type: 'chooseStart',
    character: SAMPLE_CHARACTER,
    passives,
    weapon,
  });
  return next.characters[SAMPLE_CHARACTER] as Character;
}

describe('recommended starting builds (answer 726 A)', () => {
  it('give each role a full build from what the creation offers, one tap away', () => {
    const state = sampleCampaign();
    const creation = state.creation ?? null;
    const aina = state.characters[SAMPLE_CHARACTER] as Character;
    for (const role of START_ROLES) {
      const choice = creation && buildChoice(creation, aina, role);
      expect(choice, role).not.toBeNull();
      const built = chosen(state, choice?.passives ?? [], choice?.weapon ?? 0);
      expect(
        built.passives.every((piece) => piece !== null),
        role,
      ).toBe(true);
      expect(built.weapons[0], role).not.toBeNull();
      expect(characterStats(state, built).health.value, role).toBeGreaterThan(8);
      expect(isFragile(state, built), role).toBe(false);
    }
  });

  it('skip a build whose gems or weapon the creation does not offer', () => {
    const state = sampleCampaign();
    const creation = state.creation;
    const aina = state.characters[SAMPLE_CHARACTER] as Character;
    expect(creation && buildChoice({ ...creation, weapons: [] }, aina, 'tank')).toBeNull();
    expect(creation && buildChoice({ ...creation, gems: [HEART] }, aina, 'melee')).toBeNull();
  });

  it('warn about a character with too little life, as the playtest built Greta (videogame playtest)', () => {
    const state = sampleCampaign();
    const lopsided = chosen(state, [STEADY, STEADY, STEADY, STEADY, HEART, STEADY], 1);
    expect(isFragile(state, lopsided)).toBe(true);
    const sturdy = chosen(state, [HEART, HEART, STEADY, STEADY, STEADY, STEADY], 1);
    expect(isFragile(state, sturdy)).toBe(false);
    expect(isFragile(state, state.characters[SAMPLE_CHARACTER] as Character)).toBe(false);
  });
});

describe('what a new character carries (answer 741 B)', () => {
  it('leaves the creator with one green coin and nothing else in the bank', () => {
    const started = startedCampaignForKit();
    for (const character of Object.values(started.characters)) {
      expect(
        character.bank.filter((piece) => piece !== null),
        character.id,
      ).toEqual([{ kind: 'gem', gem: 'gem_money_copper' }]);
    }
  });
});
