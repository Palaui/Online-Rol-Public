import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 1 weapons for the seasoned party in the batCave, carried second', () => {
  weaponLab('seasoned', 1, 'batCave', 'second');
});
