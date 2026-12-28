import { describe, expect, it } from 'vitest';
import { mountNewsTitle } from '../../src/ui/mountNews.ts';

describe('the card of a found mount', () => {
  it('says whether it is new, better or not', () => {
    expect(mountNewsTitle({ mount: 'm', from: null, to: 0 })).toMatch(/nova/);
    expect(mountNewsTitle({ mount: 'm', from: 0, to: 1 })).toMatch(/millor/);
    expect(mountNewsTitle({ mount: 'm', from: 1, to: 0 })).toMatch(/vostra és millor/);
  });
});
