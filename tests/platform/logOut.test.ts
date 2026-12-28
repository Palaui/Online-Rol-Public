import { describe, expect, it } from 'vitest';
import { withoutDevLogin } from '../../src/platform/logOut.ts';

describe('logging out (Platforms 2.2)', () => {
  it('drops the dev login from the address, keeping the rest', () => {
    expect(withoutDevLogin({ href: 'http://localhost:5173/?as=nil&x=1' })).toBe(
      'http://localhost:5173/?x=1',
    );
  });

  it('leaves the site login to the browser', () => {
    expect(withoutDevLogin({ href: 'https://game.example.com/' })).toBeNull();
  });
});
