import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 1 weapons for the seasoned party in the oldMine, carried by their role', () => {
  weaponLab('seasoned', 1, 'oldMine', 'role');
});
