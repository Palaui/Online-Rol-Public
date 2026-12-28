import { describe, expect, it } from 'vitest';
import { healthOf } from '../../../src/core/character/health.ts';
import { fighterHealth, isDown } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const NIL = 'character_nil';

describe('the Racó supper in a fight', () => {
  it('counts the extra life in the fight as it does outside, so a fed character is not down too soon', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const nil = base.characters[NIL];
    if (!nil) {
      throw new Error('no Nil');
    }
    const plain = healthOf(base, nil).most;
    const fed: GameState = {
      ...base,
      characters: { ...base.characters, [NIL]: { ...nil, fed: 2, wounds: plain } },
    };
    const fighting = reduce(fed, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [NIL],
      monsters: [],
      exploring: true,
    });
    const fighter = fighting.fight?.fighters.find((each) => each.source.kind === 'character');
    if (!fighter) {
      throw new Error('no fighter');
    }
    expect(fighterHealth(fighting, fighter)).toEqual({ current: 2, most: plain + 2 });
    expect(isDown(fighting, fighter)).toBe(false);
  });
});
