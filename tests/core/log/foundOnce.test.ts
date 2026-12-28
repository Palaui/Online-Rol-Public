import { describe, expect, it } from 'vitest';
import { foundLines } from '../../../src/core/log/fightLog.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { newlyFound } from '../../../src/game/map/secretPings.ts';
import { logText } from '../../../src/ui/gameLogPanel.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MEADOW = 'map_goat_meadow';

describe('a find is told once, saying what it is (answer 875 A)', () => {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const entered = reduce(base, {
    type: 'startFight',
    map: MEADOW,
    characters: Object.keys(base.characters),
    monsters: [],
    exploring: true,
  });
  const seen = entered.maps[MEADOW];
  if (!seen) {
    throw new Error('no meadow');
  }
  const meadow = { ...seen, found: {} };
  const before = { ...entered, maps: { ...entered.maps, [MEADOW]: meadow } };
  const party = Object.keys(before.characters);
  const after = {
    ...before,
    maps: { ...before.maps, [MEADOW]: { ...meadow, found: { secret_1: party } } },
  };

  it('writes one line for the whole party, naming the thing', () => {
    const lines = foundLines(before, after);
    expect(lines).toHaveLength(1);
    const [first] = lines;
    if (!first) {
      throw new Error('no line');
    }
    expect(logText(after, { ...first, time: 0 })).toMatch(/ha trobat: Pedra gravada\.$/);
  });

  it('marks the newly found thing on the map once', () => {
    const now = after.maps[MEADOW];
    if (!now) {
      throw new Error('no meadow');
    }
    expect(newlyFound(meadow, now, party[0] ?? null).map((each) => each.id)).toEqual(['secret_1']);
    expect(newlyFound(now, now, party[0] ?? null)).toEqual([]);
  });
});
