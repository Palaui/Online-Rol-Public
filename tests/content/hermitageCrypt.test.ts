import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the hermitage’s crypt (Content)', () => {
  const state = sampleCampaign();
  const hermitage = state.maps.map_hermitage;
  const crypt = state.maps.map_hermitage_crypt;

  it('is reached by a loose slab beside the altar, found with Perception', () => {
    const slab = hermitage?.exits.find((exit) => exit.to === 'map_hermitage_crypt');
    expect(slab?.hidden).toBe(14);
    expect(crypt?.roam).toBe(true);
    expect(crypt?.exits.map((exit) => exit.to)).toEqual(['map_hermitage']);
  });

  it('keeps the Weavers’ sign behind the saint and a small offering box', () => {
    const kinds = (crypt?.secrets ?? [])
      .filter((secret) => !secret.style)
      .map((secret) => secret.kind)
      .sort();
    expect(kinds).toEqual(['chest', 'mark']);
    const mark = crypt?.secrets.find((secret) => secret.kind === 'mark' && !secret.style);
    expect(mark?.text).toContain('Teixidors');
    expect(crypt?.foes).toEqual([]);
  });
});
