import { it } from 'vitest';
import { dungeonLab } from './lab.ts';

it('rates the blackSpring for every reference party', () => {
  dungeonLab('blackSpring');
});
