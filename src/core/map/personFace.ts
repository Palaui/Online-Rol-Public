import { defaultFace, type PersonFace, type Portrait } from '../character/portrait.ts';
import type { Vendor } from '../shops/shops.ts';
import { type Person, type PersonTrade, tradeOf } from './people.ts';

const TRADE_FACES: Readonly<Record<PersonTrade, Partial<PersonFace>>> = {
  villager: {},
  shepherd: { headwear: 'hood', clothes: 'brown' },
  carter: { headwear: 'cap', clothes: 'orange' },
  priest: { headwear: 'none', clothes: 'black' },
  hermit: { headwear: 'hood', clothes: 'brown', beard: 'long' },
  mayor: { headwear: 'feather', clothes: 'red' },
  agent: { headwear: 'hood', clothes: 'black' },
  jeweller: { headwear: 'circlet', clothes: 'purple' },
  healer: { headwear: 'none', clothes: 'white' },
  guard: { headwear: 'helmet', clothes: 'blue' },
  miner: { headwear: 'cap', clothes: 'grey' },
  hunter: { headwear: 'hood', clothes: 'green' },
  smith: { headwear: 'none', clothes: 'grey', mark: 'scar' },
  farmer: { headwear: 'cap', clothes: 'green' },
  innkeeper: { headwear: 'none', clothes: 'gold' },
  board: {},
  banker: { headwear: 'beret', clothes: 'gold' },
};

const VENDOR_FACE: Partial<PersonFace> = { headwear: 'bandana', clothes: 'teal' };

export function personPortrait(person: Person): Portrait {
  return (
    person.portrait ?? {
      ...defaultFace(`${person.id}:${person.name}`),
      ...TRADE_FACES[tradeOf(person)],
    }
  );
}

export function vendorPortrait(vendor: Vendor): Portrait {
  return vendor.portrait ?? { ...defaultFace(`${vendor.id}:${vendor.name}`), ...VENDOR_FACE };
}
