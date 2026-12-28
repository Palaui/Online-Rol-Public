import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 2 weapons for the blue party in the oldMine, carried by their role', () => {
  weaponLab('blue', 2, 'oldMine', 'role');
});
