import { describe, expect, it } from 'vitest';
import { familyWeapons } from '../../src/core/reputation/rankRewards.ts';
import { pieceIcon } from '../../src/ui/pieceIcon.ts';
import { describePiece } from '../../src/ui/piecePresenter.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('the marks on a piece icon (answers 830 A to 836 A)', () => {
  it('puts every guild weapon and the gems bound to it in the guilds set', () => {
    const state = startedCampaign();
    const guildWeapons = [...familyWeapons(state, 2), ...familyWeapons(state, 3)];
    expect(guildWeapons.length).toBeGreaterThan(0);
    for (const piece of guildWeapons) {
      const weapon = piece.kind === 'weapon' ? state.weapons[piece.weapon] : undefined;
      expect(weapon?.set).toBe('guilds');
      for (const gem of weapon?.gems ?? []) {
        if (state.gems[gem]?.bound) {
          expect(state.gems[gem]?.set).toBe('guilds');
        }
      }
    }
    expect(state.weapons.weapon_short_sword?.set).toBeUndefined();
  });

  it('draws the guild blazon, the tier and the unique star where they belong', () => {
    const state = startedCampaign();
    const guild = describePiece(state, {
      kind: 'weapon',
      weapon: 'weapon_daze_mace_blue',
      gems: [],
    });
    const basic = describePiece(state, { kind: 'weapon', weapon: 'weapon_short_sword', gems: [] });
    const lucky = describePiece(state, {
      kind: 'weapon',
      weapon: 'weapon_duel_blade_green',
      gems: [],
    });
    if (!guild || !basic || !lucky) {
      throw new Error('no pieces');
    }
    expect(guild.details).toContain('Conjunt: Els Gremis');
    expect(pieceIcon(guild)).toContain('piece-mark--set-guilds');
    expect(pieceIcon(basic)).toContain('>T0</text>');
    expect(pieceIcon(basic)).not.toContain('piece-mark--set');
    expect(pieceIcon(lucky)).toContain('>T1</text>');
    const unique = Object.values(state.weapons).find((weapon) => weapon.unique);
    if (unique) {
      const view = describePiece(state, { kind: 'weapon', weapon: unique.id, gems: [] });
      expect(view && pieceIcon(view)).toContain('piece-mark--unique');
    }
  });
});
