import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { healthOf } from '../../../src/core/character/health.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import { coinValue } from '../../../src/core/shops/shops.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { safePlaceOf } from '../../../src/core/world/wipe.ts';

const NIL = 'character_nil';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const end: Action = {
  type: 'endFight',
  pieces: [{ kind: 'gem', gem: 'gem_money_copper' }],
  rolls: [],
};

function ready(mode: 'videogame' | 'role'): GameState {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const characters = Object.fromEntries(
    Object.entries(base.characters).map(([id, each]) => {
      const { creating: _, ...built } = each;
      const bank = built.bank.map((piece, slot) =>
        slot < 4 ? { kind: 'gem' as const, gem: 'gem_money_copper' } : piece,
      );
      const passives = built.passives.map((piece, slot) =>
        slot === 0 ? { kind: 'gem' as const, gem: 'gem_passive_oak_heart' } : piece,
      );
      return [id, { ...built, bank, passives }];
    }),
  );
  const travelled = play(
    { ...base, characters },
    { type: 'placeParty', place: 'place_hermitage' },
    { type: 'placeParty', place: 'place_goat_meadow' },
  );
  return { ...travelled, playMode: mode };
}

function lost(mode: 'videogame' | 'role'): GameState {
  const fighting = play(ready(mode), {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: [NIL],
    monsters: [{ template: 'monster_wild_goat', count: 1 }],
  });
  const nil = fighting.characters[NIL] as Character;
  return {
    ...fighting,
    characters: { ...fighting.characters, [NIL]: { ...nil, wounds: healthOf(fighting, nil).most } },
  };
}

const coins = (state: GameState) =>
  (state.characters[NIL]?.bank ?? []).reduce((sum, piece) => sum + coinValue(state, piece), 0);
const passives = (state: GameState) =>
  (state.characters[NIL]?.passives ?? []).filter((piece) => piece !== null).length;

describe('when the whole party falls (answers 630 A, 631 A and 633 A)', () => {
  it('remembers the last safe place the party passed', () => {
    expect(ready('videogame').journey.lastSafe).toBe('place_hermitage');
  });

  it('wakes the party there in the videogame: 1 life, half a day later, fewer coins, one passive less, no loot', () => {
    const before = lost('videogame');
    const after = play(before, end);
    expect(after.fight).toBeNull();
    expect(after.journey.place).toBe('place_hermitage');
    expect(after.journey.time).toBe(before.journey.time + 12 * 60);
    const nil = after.characters[NIL] as Character;
    expect(healthOf(after, nil).current).toBe(1);
    expect(coins(after)).toBeLessThan(coins(before));
    expect(coins(after)).toBeGreaterThanOrEqual(Math.ceil(coins(before) * 0.75) - 1);
    expect(passives(after)).toBe(passives(before) - 1);
    expect(after.spoils).toEqual(before.spoils);
    expect(isGameState(after)).toBe(true);
  });

  it('asks the master in role mode, who may tell it another way', () => {
    const asked = play(lost('role'), end);
    const prompt = promptsOf(asked).find((each) => each.kind === 'wipe');
    expect(prompt).toBeDefined();
    expect(asked.journey.place).toBe('place_goat_meadow');
    const taken = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(taken.journey.place).toBe('place_hermitage');
    const told = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: false });
    expect(told.journey.place).toBe('place_goat_meadow');
  });
  it('wakes at the nearest safe place found when none was passed yet', () => {
    const fresh = ready('videogame');
    const unremembered = { ...fresh, journey: { ...fresh.journey, lastSafe: undefined } };
    const place = safePlaceOf(unremembered);
    expect(place).not.toBe('place_goat_meadow');
    expect(place && unremembered.places[place]?.discovered).toBe(true);
  });

  it('does not wipe a fight without the party, nor on a new game', () => {
    const lonely = lost('role');
    const empty = {
      ...lonely,
      fight: lonely.fight && {
        ...lonely.fight,
        fighters: lonely.fight.fighters.filter((each) => each.source.kind !== 'character'),
      },
    };
    expect(promptsOf(play(empty, end)).some((each) => each.kind === 'wipe')).toBe(false);
    const restarted = play(lost('role'), {
      type: 'startNewGame',
      fresh: sampleCampaign(),
      mode: 'role',
    });
    expect(promptsOf(restarted).some((each) => each.kind === 'wipe')).toBe(false);
  });

  it('an old wipe card does not end a new fight', () => {
    const asked = play(lost('role'), end);
    const prompt = promptsOf(asked).find((each) => each.kind === 'wipe');
    const fighting = play(asked, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [NIL],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
    });
    const taken = play(fighting, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(taken.fight).not.toBeNull();
    expect(taken.journey.time).toBe(fighting.journey.time);
  });

  it('tells the party to grow elsewhere after a second wipe at the same map (answer 725 C)', () => {
    const once = play(lost('videogame'), end);
    expect(once.advice?.kind).not.toBe('grow');
    const fighting = play(once, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [NIL],
      monsters: [{ template: 'monster_wild_goat', count: 1 }],
    });
    const nil = fighting.characters[NIL] as Character;
    const falling = {
      ...fighting,
      characters: {
        ...fighting.characters,
        [NIL]: { ...nil, wounds: healthOf(fighting, nil).most },
      },
    };
    const twice = play(falling, end);
    expect(twice.advice).toMatchObject({ kind: 'grow', map: 'map_goat_meadow', wipes: 2 });
    expect(isGameState(twice)).toBe(true);
    const elsewhere = { ...once, advice: once.advice && { ...once.advice, map: 'map_old_bridge' } };
    expect(play({ ...falling, advice: elsewhere.advice }, end).advice?.kind).not.toBe('grow');
  });

  it('remembers the map on the master card in role mode', () => {
    const asked = play(lost('role'), end);
    const prompt = promptsOf(asked).find((each) => each.kind === 'wipe');
    expect(prompt).toMatchObject({ map: 'map_goat_meadow' });
    const taken = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(taken.advice).toMatchObject({ map: 'map_goat_meadow', wipes: 1 });
  });

  it('gives advice from what the party keeps after the losses', () => {
    const after = play(lost('videogame'), end);
    expect(after.advice?.kind).toBeDefined();
    expect(after.advice?.kind).not.toBe('shop');
  });
});
