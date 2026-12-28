import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { attackPower } from '../../../src/core/fight/attack.ts';
import { weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import { forgedWeapon } from '../../../src/core/gems/merging.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function wearing(passive: string): { state: GameState; being: Character } {
  const state = startedCampaign();
  const character = state.characters.character_berta;
  const bow = state.weapons.weapon_hunting_bow;
  const sword = state.weapons.weapon_old_sword;
  if (!character || !bow || !sword) {
    throw new Error('missing pieces');
  }
  return {
    state,
    being: {
      ...character,
      passives: character.passives.map(() => ({ kind: 'gem' as const, gem: passive })),
      weapons: [forgedWeapon(sword), forgedWeapon(bow)],
    },
  };
}

const powers = (passive: string) => {
  const { state, being } = wearing(passive);
  const own = characterStats(state, being);
  const sword = weaponryOf(state, being, { kind: 'weapon', weapon: 0, skill: null });
  const bow = weaponryOf(state, being, { kind: 'weapon', weapon: 1, skill: null });
  if (!sword || !bow) {
    throw new Error('no weaponry');
  }
  return { melee: attackPower(own, sword), ranged: attackPower(own, bow) };
};

describe('Força for melee, Tensió for ranged (answer 785 A)', () => {
  it('adds Força only to melee blows', () => {
    const plain = powers('gem_passive_brave_heart');
    const strong = powers('gem_passive_strong_arm');
    expect(strong.melee).toBe(plain.melee + 6);
    expect(strong.ranged).toBe(plain.ranged);
  });

  it('adds Tensió only to ranged attacks', () => {
    const plain = powers('gem_passive_brave_heart');
    const tense = powers('gem_passive_tense_string');
    expect(tense.ranged).toBe(plain.ranged + 6);
    expect(tense.melee).toBe(plain.melee);
  });

  it('gives Tensió the same tiers and merges as Força', () => {
    const state = startedCampaign();
    const strength = Object.values(state.gems).filter(
      (gem) => gem.family === 'family_gem_strength',
    );
    const tension = Object.values(state.gems).filter((gem) => gem.family === 'family_gem_tension');
    expect(tension.map((gem) => gem.rarity).sort()).toEqual(
      strength.map((gem) => gem.rarity).sort(),
    );
    expect(state.creation?.gems).toContain('gem_passive_tense_string');
  });
});
