import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the Cor de la Vena alone for every reference party', () => {
  dungeonLab('veinHeart');
});
