import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { seatOf } from '../../src/core/online/seats.ts';
import { hasOwnCharacter, holdsSheet } from '../../src/ui/waitingRoom.ts';

describe('a login with no character (Platforms 2.2)', () => {
  it('has no sheet of its own, while the master and linked players do', () => {
    const state = sampleCampaign();
    const [nobody, nil, master] = ['palaui', 'nil', 'master'].map((login) => seatOf(login));
    if (!nobody || !nil || !master) {
      throw new Error('no seats');
    }
    expect(hasOwnCharacter(nobody, state)).toBe(false);
    expect(hasOwnCharacter(nil, state)).toBe(true);
    expect(hasOwnCharacter(master, state)).toBe(true);
  });

  it('still reaches the options, to log out or report a problem', () => {
    const state = sampleCampaign();
    const nobody = seatOf('palaui') ?? undefined;
    expect(holdsSheet(nobody, state, 'map')).toBe(true);
    expect(holdsSheet(nobody, state, 'options')).toBe(false);
    expect(holdsSheet(undefined, state, 'map')).toBe(false);
  });
});
