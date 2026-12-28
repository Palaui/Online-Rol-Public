import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 0 weapons for the start party in the batCave, carried second', () => {
  weaponLab('start', 0, 'batCave', 'second');
});
