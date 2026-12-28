import { it } from 'vitest';
import { weaponLab } from './lab.ts';

it('compares rarity 2 weapons for the blue party against the Cor de la Vena alone, carried by their role', () => {
  weaponLab('blue', 2, 'veinHeart', 'role');
});
