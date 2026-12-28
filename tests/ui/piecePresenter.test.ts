import { describe, expect, it } from 'vitest';
import {
  describePiece,
  evolutionLine,
  skillLines,
  skillSummary,
} from '../../src/ui/piecePresenter.ts';
import { testCampaign } from '../core/state/testCampaign.ts';

describe('what the player reads about a piece (Screens 2.3)', () => {
  it('tells a gem by type, bonuses, rarity and what it merges into', () => {
    expect(describePiece(testCampaign(), { kind: 'gem', gem: 'tough' })).toEqual({
      name: 'tough',
      rarity: 2,
      type: 'playerPassive',
      kindLabel: 'Passiva de personatge',
      description: '',
      details: ['Vida +3', 'Raresa 2', 'No es pot fusionar'],
      marks: { tier: 0, unique: false, set: null },
    });
  });

  it('says which rarities each merging device joins', () => {
    const device = (copies: number) =>
      describePiece(testCampaign(), { kind: 'device', copies })?.description;
    expect(device(2)).toContain('les blanques i les verdes');
    expect(device(3)).toContain('les blaves i les liles');
    expect(device(4)).toContain('les taronges');
  });

  it('gives money its value and weapons their attack', () => {
    expect(describePiece(testCampaign(), { kind: 'gem', gem: 'coin' })?.details).toContain('Val 1');
    expect(
      describePiece(testCampaign(), { kind: 'weapon', weapon: 'sword', gems: [] })?.details,
    ).toEqual(['Cos a cos', 'Atac 3', 'Abast 1', 'Raresa 1', 'No es pot fusionar']);
  });

  it('tells what a skill does, where, to whom and how often', () => {
    const state = testCampaign();
    const spin = state.gems.spin;
    if (!spin) {
      throw new Error('missing spin');
    }
    const heal = { ...spin.skill, effect: 'heal' as const, area: 'blast' as const, size: 2 };
    const jump = { ...spin.skill, effect: 'jump' as const, distance: 3, cooldown: 1 };
    const fireball = { ...spin, skill: { ...spin.skill, range: 5 } };
    expect(skillLines({ ...spin, skill: { ...heal, affects: 'allies', cooldown: 2 } })).toEqual([
      'Cura',
      'Explosió de radi 2',
      'Afecta: Aliats',
      'Recàrrega: 2 rondes',
    ]);
    expect(skillLines({ ...spin, skill: jump })).toEqual(['Saltar 3', 'Recàrrega: 1 ronda']);
    expect(skillLines(fireball)).toEqual([
      'Mal',
      'Abast 5',
      'Un objectiu',
      'Afecta: Enemics',
      'Cada torn',
    ]);
  });

  it('sums a skill up for a monster sheet, without rarity or merging', () => {
    const spin = testCampaign().gems.spin;
    expect(spin && skillSummary(spin)).toBe(
      'Dany +2 · Mal · Un objectiu · Afecta: Enemics · Cada torn',
    );
  });

  it('shows nothing for a piece the campaign does not know', () => {
    expect(describePiece(testCampaign(), { kind: 'gem', gem: 'nope' })).toBeNull();
  });
});

describe('evolution line (Mechanics 4.3)', () => {
  it('names the evolution and the copies it costs', () => {
    const state = testCampaign();
    const guard = state.gems.guard;
    if (!guard) {
      throw new Error('missing guard');
    }
    const evolving = {
      ...state,
      gems: {
        ...state.gems,
        guard: { ...guard, evolutions: [{ from: 1, to: 20, gem: 'tough' }], rarity: 2 },
      },
    };
    expect(describePiece(evolving, { kind: 'gem', gem: 'guard' })?.details).toContain(
      'Es fusiona en tough (3 còpies)',
    );
    const rolled = {
      ...guard,
      evolutions: [
        { from: 1, to: 17, gem: 'tough' },
        { from: 18, to: 20, gem: 'sharp' },
      ],
    };
    expect(evolutionLine(state, rolled)).toBe(
      'Es fusiona (2 còpies) segons un d20: tough 1–17, sharp 18–20',
    );
  });
});
