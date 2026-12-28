import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

const ODD_MAPS = ['map_odd_gorge', 'map_odd_reeds', 'map_odd_bells'];
const GUILD_MAPS = ['map_odd_gorge', 'map_odd_bells'];
const ODD_GEMS = [
  'gem_skill_swap',
  'gem_skill_flare',
  'gem_weapon_thirst',
  'gem_passive_last_stand',
];

describe('maps to try the odd pieces in (Concept: Odd Pieces)', () => {
  const state = sampleCampaign();

  it('wait unlinked, in no place of the world yet, but those the guild missions took', () => {
    const linked = Object.values(state.places).flatMap((place) => place.maps);
    for (const id of ODD_MAPS) {
      expect(state.maps[id], id).toBeDefined();
      expect(linked.includes(id), id).toBe(GUILD_MAPS.includes(id));
    }
  });

  it('hide the odd gems in their chests', () => {
    const hidden = ODD_MAPS.flatMap((id) =>
      (state.maps[id]?.secrets ?? []).flatMap((secret) =>
        secret.contents.flatMap((piece) => (piece.kind === 'gem' ? [piece.gem] : [])),
      ),
    );
    expect(hidden).toEqual(expect.arrayContaining(ODD_GEMS));
  });
});
