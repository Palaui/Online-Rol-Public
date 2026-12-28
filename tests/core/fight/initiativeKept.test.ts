import { describe, expect, it } from 'vitest';
import { type Fight, WAITING_FOR_INITIATIVE } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function rolled(): GameState {
  const base: GameState = { ...startedCampaign(), profile: 'master' };
  const started = reduce(base, {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: ['character_nil', 'character_lluc'],
    monsters: [{ template: 'monster_wild_goat', count: 2 }],
  });
  const fighters = started.fight?.fighters ?? [];
  const faces = Object.fromEntries(fighters.map((each, index) => [each.id, (index % 20) + 1]));
  return reduce(started, { type: 'rollInitiative', faces, at: 0, reason: '' });
}

function roundOver(state: GameState): GameState {
  const round = state.fight?.round ?? 0;
  let next = state;
  for (let turn = 0; turn < 20 && next.fight?.round === round; turn += 1) {
    next = reduce(next, { type: 'endTurn' });
  }
  return next;
}

describe('initiative kept for the whole fight (Marc, 2026-11-08)', () => {
  it('keeps the order of the first roll in the next rounds, without rolling again', () => {
    const first = rolled();
    const order = first.fight?.order;
    const second = roundOver(first);
    expect(second.fight?.round).toBe(2);
    expect(second.fight?.turn).not.toBe(WAITING_FOR_INITIATIVE);
    expect(second.fight?.order).toEqual(order);
    expect(roundOver(second).fight?.order).toEqual(order);
  });

  it('rolls again when someone who takes turns is not in the order', () => {
    const first = rolled();
    const fight = first.fight as Fight;
    const shorter: GameState = { ...first, fight: { ...fight, order: fight.order.slice(1) } };
    expect(roundOver(shorter).fight?.turn).toBe(WAITING_FOR_INITIATIVE);
  });
});
