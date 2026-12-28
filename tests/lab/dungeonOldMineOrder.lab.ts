import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the oldMineOrder for every reference party', () => {
  dungeonLab('oldMineOrder');
});
