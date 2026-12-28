import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the batCave for every reference party', () => {
  dungeonLab('batCave');
});
