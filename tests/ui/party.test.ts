import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { pickableCharacters } from '../../src/ui/party.ts';

describe('«Qui sóc?» on a player’s screen (four-player playtest)', () => {
  it('lists only their own character on the server, everyone for the master or locally', () => {
    const base = sampleCampaign();
    const nil = base.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('no character');
    }
    const state = {
      ...base,
      characters: { ...base.characters, [nil.id]: { ...nil, player: 'palaui' } },
    };
    const all = Object.keys(state.characters).length;
    expect(
      pickableCharacters(state, { login: 'palaui', role: 'player' }).map((each) => each.id),
    ).toEqual([SAMPLE_CHARACTER]);
    expect(pickableCharacters(state, { login: 'master', role: 'master' })).toHaveLength(all);
    expect(pickableCharacters(state)).toHaveLength(all);
  });
});
