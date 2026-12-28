import { describe, expect, it } from 'vitest';
import type { GameState } from '../../src/core/state/gameState.ts';
import { startedCampaign } from './startingParty.ts';

function chestsWith(state: GameState, gem: string): string[] {
  return Object.values(state.maps).flatMap((map) =>
    map.secrets
      .filter(
        (secret) =>
          secret.kind === 'chest' &&
          secret.contents.some((piece) => piece.kind === 'gem' && piece.gem === gem),
      )
      .map(() => map.id),
  );
}

describe('where weapon passives come from (answer 865 A)', () => {
  const state = startedCampaign();

  it('sells the white Tall and Perforació at the Ferrer', () => {
    const ferrer = state.maps.map_riudarenes_market?.vendors.find(
      (vendor) => vendor.name === 'Ferrer',
    );
    const sold = (ferrer?.stock ?? []).flatMap((item) =>
      item.piece.kind === 'gem' ? [item.piece.gem] : [],
    );
    expect(sold).toEqual(expect.arrayContaining(['gem_weapon_keen_edge', 'gem_weapon_steel_tip']));
  });

  it('hides the green ones in the valley’s chests', () => {
    expect(chestsWith(state, 'gem_weapon_razor_edge')).toEqual(
      expect.arrayContaining(['map_old_bridge', 'map_old_mine']),
    );
    expect(chestsWith(state, 'gem_weapon_armour_breaker')).toEqual(
      expect.arrayContaining(['map_reed_beds', 'map_bat_cave']),
    );
  });

  it('offers their tier 1 among the guild’s rewards', () => {
    const offered = Object.values(state.quests).flatMap((quest) =>
      quest.rewards.choices.flat().flatMap((piece) => (piece.kind === 'gem' ? [piece.gem] : [])),
    );
    expect(offered).toEqual(
      expect.arrayContaining(['gem_weapon_fine_edge_green', 'gem_weapon_deep_tip_green']),
    );
  });
});
