import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { foesSeeParty } from '../../../src/core/fight/fight.ts';
import { foundBy, PARTY, withFound } from '../../../src/core/map/secrets.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const MEADOW = 'map_goat_meadow';

function videogame(): GameState {
  return play(
    { ...sampleCampaign(), profile: 'master' },
    { type: 'setPlayMode', mode: 'videogame' },
  );
}

const party = (state: GameState) => Object.keys(state.characters);

describe('the videogame mode (Mechanics 5.16b)', () => {
  it('lets the party explore, fight, roll and end fights without a master', () => {
    const state = videogame();
    expect(state.profile).toBe('player');
    const exploring = play(state, {
      type: 'startFight',
      map: MEADOW,
      characters: party(state),
      monsters: [],
      exploring: true,
    });
    expect(exploring.fight?.exploring).toBe(true);
    const fighting = play(exploring, { type: 'beginCombat' });
    expect(fighting.fight?.exploring).toBe(false);
    const faces = Object.fromEntries((fighting.fight?.fighters ?? []).map((each) => [each.id, 10]));
    const rolled = play(fighting, { type: 'rollInitiative', faces, at: 1, reason: '' });
    expect(rolled.fight?.order.length).toBeGreaterThan(0);
    const ended = play(rolled, { type: 'endFight', pieces: [], rolls: [] });
    expect(ended.fight).toBeNull();
  });

  it('lets the party travel and rest, but not use the master’s tools', () => {
    const state = videogame();
    const rested = play(state, { type: 'rest', rest: 'short', force: false });
    expect(rested).not.toBe(state);
    expect(play(state, { type: 'setProfile', profile: 'master' }).profile).toBe('player');
    const table = sampleCampaign();
    expect(play(table, { type: 'rest', rest: 'short', force: false })).toBe(table);
  });

  it('starts the combat when a foe in sight is close enough to see the party', () => {
    const state = play(videogame(), {
      type: 'startFight',
      map: MEADOW,
      characters: party(videogame()),
      monsters: [],
      exploring: true,
    });
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    expect(foesSeeParty(state, fight)).toBe(false);
    const goat = fight.fighters.find((each) => each.side === 'foes');
    const near = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === goat?.id ? { ...each, tile: { x: 3, y: 7 } } : each,
      ),
    };
    expect(foesSeeParty(state, near)).toBe(true);
  });

  it('shows what anyone in the party has found', () => {
    const map = sampleCampaign().maps.map_black_spring;
    const secret = map?.secrets[0];
    if (!map || !secret) {
      throw new Error('no secret');
    }
    expect(foundBy(map, secret.id, PARTY)).toBe(false);
    expect(foundBy(withFound(map, secret.id, 'character_nil'), secret.id, PARTY)).toBe(true);
  });
});

describe('how foes see (Mechanics 5.16b)', () => {
  const lookout = (facing: 'left' | 'right', x: number) => {
    const state = play(videogame(), {
      type: 'startFight',
      map: MEADOW,
      characters: party(videogame()),
      monsters: [],
      exploring: true,
    });
    const fight = state.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const goat = fight.fighters.find((each) => each.side === 'foes');
    const moved = {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.id === goat?.id ? { ...each, tile: { x, y: 7 }, facing } : each,
      ),
    };
    return foesSeeParty(state, moved);
  };

  it('see ahead in a cone, as far as 3 plus their perception', () => {
    expect(lookout('left', 4)).toBe(true);
    expect(lookout('left', 6)).toBe(false);
  });

  it('do not see behind them, unless someone stands right beside', () => {
    expect(lookout('right', 3)).toBe(false);
    expect(lookout('right', 1)).toBe(true);
  });
});
