import { describe, expect, it } from 'vitest';
import { VERSION_LABEL } from '../../src/app/version.ts';

describe('version label', () => {
  it('is the phase letter followed by the version', () => {
    expect(VERSION_LABEL).toMatch(/^[SABG] \d+\.\d+\.\d+$/);
  });
});
