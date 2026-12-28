import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { innSleepPrice } from '../../../src/core/world/innSleep.ts';
import { MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const coin = (gem: string): Piece => ({ kind: 'gem', gem });

function hurtAtTavern(): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const nil = base.characters.character_nil;
  const lluc = base.characters.character_lluc;
  if (!nil || !lluc) {
    throw new Error('no party');
  }
  const hurt = {
    ...base,
    characters: {
      ...base.characters,
      character_nil: {
        ...nil,
        wounds: 4,
        bank: [...Array.from({ length: 6 }, () => coin('gem_money_copper')), ...nil.bank.slice(6)],
      },
      character_lluc: { ...lluc, wounds: 2 },
    },
    spentUses: { character_nil: { gem_skill_thrust: 1 } },
  };
  const started = reduce(hurt, {
    type: 'startFight',
    map: 'map_riudarenes_market',
    characters: ['character_nil'],
    monsters: [],
    exploring: true,
  });
  const fighter = started.fight?.fighters[0];
  return {
    ...reduce(started, {
      type: 'moveFighter',
      fighter: fighter?.id ?? '',
      to: { x: 23, y: 27 },
      free: true,
    }),
    profile: 'player',
    selected: 'character_nil',
  };
}

describe('the rest summary (answer 459 A)', () => {
  it('tells the time slept, what each character healed, the uses back and the price', () => {
    const state = hurtAtTavern();
    const slept = reduce(state, {
      type: 'sleepAtInn',
      character: 'character_nil',
      person: 'person_innkeeper',
    });
    const report = slept.restReport;
    expect(report?.kind).toBe('sleep');
    expect(report?.from).toBe(state.journey.time);
    expect(report?.to).toBe(slept.journey.time);
    expect(report?.characters.find((each) => each.id === 'character_nil')?.healed).toBe(4);
    expect(report?.characters.find((each) => each.id === 'character_lluc')?.healed).toBe(2);
    expect(report?.characters.find((each) => each.id === 'character_nil')?.uses).toBe(1);
    expect(report?.price).toBe(innSleepPrice(state));
    expect(report?.payer).toBe('character_nil');
    expect(slept.log.at(-1)?.params.healed).toContain('+4');
  });

  it('keeps no summary when nothing happened, and counts a wait', () => {
    const state = hurtAtTavern();
    const away = reduce(state, {
      type: 'sleepAtInn',
      character: 'character_nil',
      person: 'nobody',
    });
    expect(away.restReport).toBeUndefined();
    const waited = reduce(state, {
      type: 'waitUntil',
      character: 'character_nil',
      person: 'person_innkeeper',
      hour: 12,
    });
    expect(waited.restReport?.kind).toBe('wait');
    expect((waited.restReport?.to ?? 0) - (waited.restReport?.from ?? 0)).toBeGreaterThan(
      MINUTES_PER_HOUR - 1,
    );
  });
});

describe('a rest taken hungry (answer 735: hunger only costs −3 to the rolls)', () => {
  it('heals as any other rest', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const nil = base.characters.character_nil;
    if (!nil) {
      throw new Error('no Nil');
    }
    const hungry: GameState = {
      ...base,
      journey: { ...base.journey, place: 'place_black_spring', time: 2000 },
      meal: { since: 0, hours: 12 },
      characters: { ...base.characters, character_nil: { ...nil, wounds: 5 } },
    };
    const rested = reduce(hungry, { type: 'rest', rest: 'short', force: false });
    expect(rested.characters.character_nil?.wounds).toBeLessThan(5);
    expect(
      rested.restReport?.characters.find((each) => each.id === 'character_nil')?.healed,
    ).toBeGreaterThan(0);
  });
});
