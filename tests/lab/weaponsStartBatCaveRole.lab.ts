import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 0 weapons for the start party in the batCave, carried by their role', () => {
  weaponLab('start', 0, 'batCave', 'role');
});
