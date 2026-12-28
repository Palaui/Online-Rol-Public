import { describe, expect, it } from 'vitest';
import type { Person } from '../../src/core/map/people.ts';
import type { Vendor } from '../../src/core/shops/shops.ts';
import { shortName } from '../../src/game/map/nameLabels.ts';
import { personBadges, vendorBadges } from '../../src/game/map/personBadges.ts';

const PERSON: Person = {
  id: 'person_1',
  name: 'Tomàs, el pastor',
  tile: { x: 1, y: 1 },
  note: '',
  healPrice: 0,
  unfixes: false,
};

const vendor = (kinds: readonly ('weapon' | 'gem')[]): Vendor => ({
  id: 'vendor_1',
  name: 'Ferrer',
  tile: { x: 2, y: 2 },
  facing: 'down',
  stock: kinds.map((kind) => ({
    piece:
      kind === 'weapon' ? { kind, weapon: 'weapon_old_sword' } : { kind, gem: 'gem_money_shard' },
    price: 1,
    left: 1,
  })),
});

describe('what people show over their heads (ArtAndAudio 1.4)', () => {
  it('shows a main quest, a side quest, a ready one or one in progress, then their services', () => {
    expect(personBadges(PERSON, 'main')).toEqual(['main']);
    expect(personBadges(PERSON, 'new')).toEqual(['side']);
    expect(personBadges(PERSON, 'ready')).toEqual(['ready']);
    expect(personBadges({ ...PERSON, healPrice: 2 }, 'active')).toEqual(['active', 'heal']);
    expect(personBadges({ ...PERSON, unfixes: true }, null)).toEqual(['unfix']);
    expect(personBadges(PERSON, null)).toEqual(['talk']);
  });

  it('shows what a vendor sells', () => {
    expect(vendorBadges(vendor(['weapon', 'weapon']))).toEqual(['weapons']);
    expect(vendorBadges(vendor(['gem']))).toEqual(['gems']);
    expect(vendorBadges(vendor(['gem', 'weapon']))).toEqual(['wares']);
  });

  it('names them by the first part of their name', () => {
    expect(shortName('Tomàs, el pastor')).toBe('Tomàs');
    expect(shortName('Mossèn Andreu')).toBe('Mossèn Andreu');
  });
});
