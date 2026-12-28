import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the blueVein for every reference party', () => {
  dungeonLab('blueVein');
});
