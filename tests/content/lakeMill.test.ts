import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the Molí de l’Estany (Content)', () => {
  const state = sampleCampaign();
  const ground = state.maps.map_mill_ground;
  const library = state.maps.map_mill_library;
  const attic = state.maps.map_mill_attic;

  it('is a tower of three floors, each over the one below, explored freely', () => {
    expect(state.places.place_lake_mill?.maps).toEqual(['map_mill_ground']);
    expect(library?.below?.map).toBe('map_mill_ground');
    expect(attic?.below?.map).toBe('map_mill_library');
    for (const map of [ground, library, attic]) {
      expect(map?.roam).toBe(true);
      expect(map?.foes).toEqual([]);
    }
  });

  it('climbs by stairs that line up from floor to floor', () => {
    const up = ground?.exits.find((exit) => exit.to === 'map_mill_library');
    const down = library?.exits.find((exit) => exit.to === 'map_mill_ground');
    const below = library?.below;
    expect(up && down && below && { x: down.tile.x + below.x, y: down.tile.y + below.y }).toEqual(
      up?.tile,
    );
    expect(attic?.exits.map((exit) => exit.to)).toEqual(['map_mill_library']);
  });

  it('keeps the librarian and, in the attic, a hidden chest and an old record', () => {
    expect(library?.people.map((person) => person.name)).toEqual(['Remei, la mestressa del molí']);
    expect((attic?.secrets ?? []).map((secret) => secret.kind).sort()).toEqual(['chest', 'mark']);
  });
});
