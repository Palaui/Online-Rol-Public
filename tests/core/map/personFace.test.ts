import { describe, expect, it } from 'vitest';
import { emptyCampaign } from '../../../src/content/sampleCampaign.ts';
import { defaultFace, isPortrait, type Portrait } from '../../../src/core/character/portrait.ts';
import { type Person, personFits } from '../../../src/core/map/people.ts';
import { personPortrait, vendorPortrait } from '../../../src/core/map/personFace.ts';
import { type Vendor, vendorFits } from '../../../src/core/shops/shops.ts';

const rosa: Person = {
  id: 'person_1',
  name: 'Rosa',
  tile: { x: 1, y: 1 },
  note: '',
  healPrice: 0,
  unfixes: false,
  trade: 'guard',
};

const marxant: Vendor = {
  id: 'vendor_1',
  name: 'Marxant',
  tile: { x: 2, y: 1 },
  facing: 'down',
  stock: [],
};

describe('one face for each person of the world (Mechanics 6.2)', () => {
  it('dresses a person by their trade when the master chose no face', () => {
    const face = personPortrait(rosa);
    expect(isPortrait(face)).toBe(true);
    expect(face).toMatchObject({ kind: 'person', headwear: 'helmet', clothes: 'blue' });
    expect(personPortrait(rosa)).toEqual(face);
    expect(personPortrait({ ...rosa, id: 'person_2', name: 'Pere' })).not.toEqual(face);
  });

  it('shows the face the master chose, for people and vendors', () => {
    const chosen: Portrait = { ...defaultFace('x'), headwear: 'crown' };
    expect(personPortrait({ ...rosa, portrait: chosen })).toEqual(chosen);
    expect(vendorPortrait({ ...marxant, portrait: chosen })).toEqual(chosen);
    expect(isPortrait(vendorPortrait(marxant))).toBe(true);
  });

  it('refuses a face that is not one', () => {
    const broken = { kind: 'person', hair: 'feathers' } as unknown as Portrait;
    expect(personFits({ ...rosa, portrait: broken })).toBe(false);
    expect(vendorFits(emptyCampaign(), { ...marxant, portrait: broken })).toBe(false);
  });
});
