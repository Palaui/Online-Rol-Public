import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { characterStats } from '../../../src/core/character/stats.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';

const NIL = 'character_nil';
const LLUC = 'character_lluc';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function atHome(): GameState {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const styled = Object.fromEntries(
    Object.entries(base.characters).map(([id, each]) => [
      id,
      id === NIL ? { ...each, room: 'forest' } : each,
    ]),
  );
  return play(
    { ...base, characters: styled },
    { type: 'startFight', map: VEIN_HOME, characters: [NIL], monsters: [], exploring: true },
  );
}

describe('Ben descansat (answer 595 A)', () => {
  it('sleeping in the Racó gives +1 to the stat of one’s room style, until the next long rest', () => {
    const before = atHome();
    const slept = play(before, { type: 'sleepAtHome', character: NIL });
    const nil = slept.characters[NIL];
    const was = before.characters[NIL];
    if (!nil || !was) {
      throw new Error('no character');
    }
    expect(nil.rested).toBe('perception');
    expect(
      characterStats(slept, nil).perception.value - characterStats(before, was).perception.value,
    ).toBe(1);
    expect(slept.characters[LLUC]?.rested).toBeUndefined();
    expect(isGameState(slept)).toBe(true);
    const again = play(
      { ...slept, characters: { ...slept.characters, [NIL]: { ...nil, room: 'armoury' } } },
      { type: 'sleepAtHome', character: NIL },
    );
    expect(again.characters[NIL]?.rested).toBe('damage');
  });

  it('wears off with a long rest anywhere else', () => {
    const slept = play(atHome(), { type: 'sleepAtHome', character: NIL });
    const away = play({ ...slept, fight: null }, { type: 'rest', rest: 'long', force: true });
    expect(away.characters[NIL]?.rested).toBeUndefined();
  });
});
