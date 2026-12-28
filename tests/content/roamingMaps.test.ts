import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

const FIGHTS_ONLY = ['map_riudarenes_arena'];

describe('maps only for exploring (Marc: «la cabana del caçador hauria de ser exploració lliure»)', () => {
  it('lets the party walk freely wherever people or vendors wait and no foe does', () => {
    const maps = Object.values(sampleCampaign().maps);
    const fenced = maps.filter(
      (map) =>
        map.foes.length === 0 &&
        map.people.length + map.vendors.length > 0 &&
        !FIGHTS_ONLY.includes(map.id) &&
        map.roam !== true,
    );
    expect(fenced.map((map) => map.id)).toEqual([]);
    expect(maps.find((map) => map.id === 'map_hunter_hut')?.roam).toBe(true);
  });
});
