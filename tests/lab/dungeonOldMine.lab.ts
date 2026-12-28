import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the oldMine for every reference party', () => {
  dungeonLab('oldMine');
});
