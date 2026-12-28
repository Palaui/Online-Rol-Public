import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { partyHasDevice } from '../../../src/core/gems/devices.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function withForge(level: number, home: boolean): GameState {
  const started = {
    ...startedCampaign(),
    devices: [2],
    home: { levels: { forge: level }, earned: [] },
  };
  return home
    ? play(started, {
        type: 'startFight',
        map: VEIN_HOME,
        characters: [SAMPLE_CHARACTER],
        monsters: [],
        exploring: true,
      })
    : started;
}

describe('the forge is the merger (answers 544 A, 561 A, 578)', () => {
  it('keeps the device of 2 with the party everywhere', () => {
    expect(partyHasDevice(withForge(0, false), 2)).toBe(true);
  });

  it('works the devices of 3, 4 and 5 only in the Racó, at forge levels 1, 3 and 5', () => {
    expect(partyHasDevice(withForge(5, false), 3)).toBe(false);
    expect(partyHasDevice(withForge(1, true), 3)).toBe(true);
    expect(partyHasDevice(withForge(2, true), 4)).toBe(false);
    expect(partyHasDevice(withForge(3, true), 4)).toBe(true);
    expect(partyHasDevice(withForge(4, true), 5)).toBe(false);
    expect(partyHasDevice(withForge(5, true), 5)).toBe(true);
  });

  it('turns a device of 3 or more found in the world into a forge level ready to install', () => {
    const found = play(
      { ...withForge(0, false), spoils: [{ kind: 'device', copies: 4 }] },
      { type: 'takeSpoil', character: SAMPLE_CHARACTER, index: 0 },
    );
    expect(found.devices).toEqual([2]);
    expect(found.home.earned).toEqual(['forge:3']);
  });
});
