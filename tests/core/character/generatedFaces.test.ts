import { describe, expect, it } from 'vitest';
import { defaultFace } from '../../../src/core/character/portrait.ts';
import { personPortrait, vendorPortrait } from '../../../src/core/map/personFace.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('generated faces (Marc: «hi ha dones amb vel facial»)', () => {
  it('never grow a beard by chance', () => {
    const beards = Array.from({ length: 200 }, (_, index) => defaultFace(`person_${index}`).beard);
    expect(new Set(beards)).toEqual(new Set(['none']));
  });

  it('leave beards to the trades that wear one and to the faces the master picks', () => {
    const state = startedCampaign();
    const people = Object.values(state.maps).flatMap((map) => map.people);
    const bearded = people.filter((person) => {
      const face = personPortrait(person);
      return face.kind === 'person' && face.beard !== 'none';
    });
    for (const person of bearded) {
      expect(person.portrait !== undefined || person.trade === 'hermit', person.name).toBe(true);
    }
    const vendors = Object.values(state.maps).flatMap((map) => map.vendors);
    for (const vendor of vendors) {
      const face = vendorPortrait(vendor);
      expect(face.kind === 'person' && face.beard !== 'none' && !vendor.portrait).toBe(false);
    }
  });
});
