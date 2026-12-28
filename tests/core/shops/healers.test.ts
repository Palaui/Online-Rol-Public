import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { pay } from '../../../src/core/shops/shops.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { healingFor } from '../../../src/core/state/healers.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const coin = (gem: string): Piece => ({ kind: 'gem', gem });
const MAP = 'map_goat_meadow';

function atTheHermit(wounds: number, bank: (Piece | null)[], tile = { x: 1, y: 7 }) {
  const base: GameState = { ...sampleCampaign(), profile: 'master' };
  const id = Object.keys(base.characters)[0] ?? '';
  const being = base.characters[id];
  if (!being) {
    throw new Error('no character');
  }
  const placed = play(
    { ...base, characters: { ...base.characters, [id]: { ...being, wounds, bank } } },
    { type: 'placePerson', map: MAP, tile, name: 'Ermità' },
  );
  const hermit = placed.maps[MAP]?.people[0];
  if (!hermit) {
    throw new Error('no hermit');
  }
  const state = play(
    placed,
    { type: 'savePerson', map: MAP, person: { ...hermit, healPrice: 2 } },
    { type: 'startFight', map: MAP, characters: [id], monsters: [], exploring: true },
  );
  return { state, id, heal: { type: 'healAtPerson', character: id, person: hermit.id } as const };
}

describe('healers (Mechanics 4.8)', () => {
  it('pay coins with change, like buying nothing', () => {
    const state = sampleCampaign();
    expect(pay(state, [coin('gem_money_copper'), null], 2)).toEqual({ bank: [null, null] });
    expect(pay(state, [coin('gem_money_shard')], 2)).toEqual({ problem: 'not_enough_coins' });
  });

  it('heal a hurt character beside them fully, for their price', () => {
    const { state, id, heal } = atTheHermit(3, [coin('gem_money_copper'), null]);
    expect(state.fight?.fighters[0]?.tile).toEqual({ x: 0, y: 6 });
    const healed = play(state, heal);
    expect(healed.characters[id]?.wounds).toBe(0);
    expect(healed.characters[id]?.bank).toEqual([null, null]);
  });

  it('refuse who is not hurt, cannot pay or stands too far', () => {
    const fine = atTheHermit(0, [coin('gem_money_copper')]);
    expect(healingFor(fine.state, fine.heal)).toEqual({ problem: 'not_hurt' });
    const poor = atTheHermit(3, [coin('gem_money_shard')]);
    expect(play(poor.state, poor.heal)).toBe(poor.state);
    const far = atTheHermit(3, [coin('gem_money_copper')], { x: 6, y: 6 });
    expect(play(far.state, far.heal)).toBe(far.state);
  });
});
