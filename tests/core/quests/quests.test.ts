import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../../src/content/newContent.ts';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { claimOutcome, worn } from '../../../src/core/quests/claim.ts';
import {
  currentMainQuest,
  giverWithin,
  placeQuestMark,
  questFits,
  questMark,
  questsOffered,
  questUnlocked,
  rewardsOf,
} from '../../../src/core/quests/quests.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const SHARD: Piece = { kind: 'gem', gem: 'gem_money_shard' };
const COPPER: Piece = { kind: 'gem', gem: 'gem_money_copper' };
const FIRST = 'quest_black_spring';

function withBank(state: GameState, id: string, bank: (Piece | null)[]): GameState {
  const character = state.characters[id];
  if (!character) {
    throw new Error(`missing ${id}`);
  }
  return { ...state, characters: { ...state.characters, [id]: { ...character, bank } } };
}

const done = () =>
  play(
    startedCampaign(),
    { type: 'acceptQuest', quest: FIRST },
    { type: 'completeQuest', quest: FIRST },
  );

const shards = { kind: 'gem', id: 'gem_money_shard', face: 1, reason: 'Fusió' } as const;

describe('merging while taking a reward (Mechanics 4.10)', () => {
  const claim = { character: SAMPLE_CHARACTER, quest: FIRST, picks: [0], at: 5 };
  const ready = (): GameState => ({ ...done(), devices: [2] });
  const nil = (state: GameState) => state.characters[SAMPLE_CHARACTER];

  it('joins equipped copies too, and the result goes back to their slot', () => {
    const heart = { kind: 'gem', id: 'gem_passive_brave_heart', face: 1, reason: 'Fusió' } as const;
    const after = play(ready(), { type: 'claimReward', ...claim, merges: [heart] });
    expect(nil(after)?.passives.slice(0, 2)).toEqual([
      { kind: 'gem', gem: 'gem_passive_steady_heart' },
      null,
    ]);
  });

  it('joins weapons, which come out with their own gems and one slot free, rolling the d20 when it splits', () => {
    const sword = { kind: 'weapon', weapon: 'weapon_old_sword', gems: [null] } as const;
    const armed = withBank(ready(), SAMPLE_CHARACTER, [sword, null, null, null]);
    const swords = { kind: 'weapon', id: 'weapon_old_sword', face: 1, reason: 'Fusió' } as const;
    const once = play(armed, { type: 'claimReward', ...claim, picks: [1], merges: [swords] });
    expect(nil(once)?.weapons[0]).toEqual({
      kind: 'weapon',
      weapon: 'weapon_short_sword',
      gems: [
        { kind: 'gem', gem: 'gem_skill_sweep' },
        { kind: 'gem', gem: 'gem_skill_thrust' },
        null,
      ],
    });
    expect(nil(once)?.bank[0]?.kind).not.toBe('weapon');
    const green = {
      kind: 'weapon',
      weapon: 'weapon_short_sword',
      gems: [null, null, null],
    } as const;
    const twice = withBank({ ...armed, characters: { ...armed.characters } }, SAMPLE_CHARACTER, [
      green,
      green,
      null,
      null,
    ]);
    const lucky = { kind: 'weapon', id: 'weapon_short_sword', face: 18, reason: 'Fusió' } as const;
    const after = play(twice, { type: 'claimReward', ...claim, merges: [lucky] });
    expect(
      nil(after)?.bank.some(
        (piece) => piece?.kind === 'weapon' && piece.weapon === 'weapon_duel_sword',
      ),
    ).toBe(true);
    expect(after.rolls.at(-1)?.faces).toEqual([18]);
  });
});

describe('quests (Mechanics 4.10)', () => {
  it('ships quests that fit, each given by a person on a map', () => {
    const state = startedCampaign();
    expect(Object.values(state.quests).filter((quest) => quest.guild === undefined)).toHaveLength(
      11,
    );
    for (const quest of Object.values(state.quests)) {
      expect(questFits(state, quest)).toBe(true);
      expect(quest.giver === null).toBe(quest.id === 'quest_weavers_door');
    }
  });

  it('goes in progress when taken and shows the places it leads to', () => {
    const state = startedCampaign();
    expect(state.places.place_bat_cave?.discovered).toBe(false);
    const taken = play(state, { type: 'acceptQuest', quest: 'quest_lost_miner' });
    expect(taken.questLog).toEqual({ quest_lost_miner: 'active' });
    expect(taken.places.place_bat_cave?.discovered).toBe(true);
    expect(
      Object.values(taken.paths).some(
        (path) => path.discovered && [path.from, path.to].includes('place_bat_cave'),
      ),
    ).toBe(true);
    expect(play(taken, { type: 'acceptQuest', quest: 'quest_lost_miner' })).toBe(taken);
  });

  it('gives each character their own reward when the master completes it', () => {
    const asPlayer = play(
      { ...startedCampaign(), profile: 'player' },
      { type: 'acceptQuest', quest: FIRST },
    );
    expect(play(asPlayer, { type: 'completeQuest', quest: FIRST })).toBe(asPlayer);
    const state = done();
    expect(state.questLog[FIRST]).toBe('done');
    for (const id of Object.keys(state.characters)) {
      const [reward] = rewardsOf(state, id);
      expect(reward?.simple).toEqual([COPPER, SHARD]);
      expect(reward?.choices[0]).toHaveLength(5);
    }
  });

  it('puts the simple pieces in the bank and a weapon in an empty weapon slot, once (687 A)', () => {
    const state = done();
    const claim = { character: SAMPLE_CHARACTER, quest: FIRST, picks: [1], merges: [] };
    const claimed = play(state, { type: 'claimReward', ...claim });
    const bank = claimed.characters[SAMPLE_CHARACTER]?.bank ?? [];
    expect(bank.slice(0, 4).map((piece) => piece?.kind)).toEqual(['gem', 'gem', 'gem', undefined]);
    expect(claimed.characters[SAMPLE_CHARACTER]?.weapons.filter(Boolean)).toHaveLength(
      (state.characters[SAMPLE_CHARACTER]?.weapons.filter(Boolean).length ?? 0) + 1,
    );
    expect(rewardsOf(claimed, SAMPLE_CHARACTER)).toEqual([]);
    expect(rewardsOf(claimed, 'character_lluc')).toHaveLength(1);
    expect(claimOutcome(state, { ...claim, picks: [] })).toBe('pick_each');
    expect(claimOutcome(state, { ...claim, picks: [9] })).toBe('pick_each');
  });

  it('puts a passive gem into an empty passive slot when the bank is full (687 A)', () => {
    const base = withBank(done(), SAMPLE_CHARACTER, [SHARD, SHARD, SHARD, SHARD]);
    const nil = base.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('no character');
    }
    const heart = { kind: 'gem', gem: 'gem_passive_brave_heart' } as const;
    const state: GameState = {
      ...base,
      characters: {
        ...base.characters,
        [SAMPLE_CHARACTER]: {
          ...nil,
          passives: nil.passives.map((piece, at) => (at === 0 ? null : piece)),
        },
      },
      rewards: {
        ...base.rewards,
        [SAMPLE_CHARACTER]: [{ quest: 'gift', simple: [heart], choices: [] }],
      },
    };
    const claimed = claimOutcome(state, {
      character: SAMPLE_CHARACTER,
      quest: 'gift',
      picks: [],
      merges: [],
    });
    expect(typeof claimed === 'string' ? claimed : claimed.character.passives[0]).toEqual(heart);
  });

  it('waits while there is no room, and merges with the party’s device to make room', () => {
    const full = withBank(done(), SAMPLE_CHARACTER, [SHARD, SHARD, SHARD, null]);
    const claim = { character: SAMPLE_CHARACTER, quest: FIRST, picks: [0], merges: [] };
    expect(claimOutcome(full, claim)).toBe('no_room');
    expect(claimOutcome(full, { ...claim, merges: [shards] })).toBe('cannot_merge');
    const withDevice: GameState = { ...full, devices: [2] };
    const merged = claimOutcome(withDevice, { ...claim, merges: [shards, shards] });
    expect(
      typeof merged === 'string' ? merged : merged.character.bank.map((piece) => piece?.kind),
    ).toEqual(['gem', 'gem', 'gem', undefined]);
  });

  it('is offered by its giver to a character beside them while exploring', () => {
    const exploring = play(startedCampaign(), {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    });
    const nil = exploring.fight?.fighters[0]?.id ?? '';
    const far = play(exploring, {
      type: 'moveFighter',
      fighter: nil,
      to: { x: 9, y: 7 },
      free: true,
    });
    expect(giverWithin(far, SAMPLE_CHARACTER, 'person_shepherd')).toBe(false);
    const beside = play(exploring, {
      type: 'moveFighter',
      fighter: nil,
      to: { x: 6, y: 13 },
      free: true,
    });
    expect(giverWithin(beside, SAMPLE_CHARACTER, 'person_shepherd')).toBe(true);
    expect(giverWithin(beside, SAMPLE_CHARACTER, 'person_1')).toBe(false);
  });

  it('keeps an empty choice while it is written, and leaves it out of the rewards', () => {
    const state = startedCampaign();
    const first = state.quests[FIRST];
    if (!first) {
      throw new Error('no quest');
    }
    const edited = play(state, {
      type: 'saveQuest',
      quest: { ...first, rewards: { ...first.rewards, choices: [...first.rewards.choices, []] } },
    });
    expect(edited.quests[FIRST]?.rewards.choices).toHaveLength(2);
    const done = play(
      edited,
      { type: 'acceptQuest', quest: FIRST },
      { type: 'completeQuest', quest: FIRST },
    );
    expect(rewardsOf(done, SAMPLE_CHARACTER)[0]?.choices).toHaveLength(1);
  });

  it('marks a giver with a new quest, then while it is in progress, then not at all', () => {
    const market = 'map_riudarenes_market';
    const fresh = startedCampaign();
    expect(questMark(fresh, market, 'person_shepherd')).toBe('main');
    expect(questMark(fresh, market, 'person_carter')).toBeNull();
    expect(questMark(fresh, market, 'person_order_agent')).toBeNull();
    expect(questMark(fresh, market, 'person_1')).toBeNull();
    expect(placeQuestMark(fresh, [market])).toBe('main');
    const meadow = 'quest_goat_meadow';
    const taken = play(fresh, { type: 'acceptQuest', quest: meadow });
    expect(questMark(taken, market, 'person_shepherd')).toBe('active');
    const finished = play(taken, { type: 'completeQuest', quest: meadow });
    expect(questMark(finished, market, 'person_shepherd')).toBeNull();
    expect(questMark(finished, market, 'person_carter')).toBe('main');
    const found = play(
      finished,
      { type: 'acceptQuest', quest: 'quest_lost_miner' },
      { type: 'completeQuest', quest: 'quest_lost_miner' },
    );
    expect(questMark(found, market, 'person_order_agent')).toBe('new');
  });

  it('opens the goats of the meadow first and keeps the mine for after Jaume', () => {
    const fresh: GameState = { ...startedCampaign(), profile: 'player' };
    const open = (state: GameState) =>
      Object.values(state.quests)
        .filter(
          (quest) =>
            quest.giver !== null && quest.guild === undefined && questUnlocked(state, quest),
        )
        .map((quest) => quest.id);
    expect(open(fresh)).toEqual(['quest_goat_meadow']);
    const later = play(
      { ...fresh, profile: 'master' },
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
      { type: 'completeQuest', quest: 'quest_goat_meadow' },
      { type: 'acceptQuest', quest: 'quest_old_bridge' },
      { type: 'completeQuest', quest: 'quest_old_bridge' },
    );
    expect(open({ ...later, profile: 'player' }).sort()).toEqual([
      'quest_black_spring',
      'quest_goat_meadow',
      'quest_old_bridge',
    ]);
    const spring = play(
      later,
      { type: 'acceptQuest', quest: 'quest_black_spring' },
      { type: 'completeQuest', quest: 'quest_black_spring' },
    );
    expect(open({ ...spring, profile: 'player' })).toContain('quest_lost_miner');
  });

  it('waits for the quests it requires, unless the master gives it', () => {
    const market = 'map_riudarenes_market';
    const base = startedCampaign();
    const bridge = base.quests.quest_old_bridge;
    if (!bridge) {
      throw new Error('no quest');
    }
    const locked = play(base, {
      type: 'saveQuest',
      quest: { ...bridge, requires: [FIRST], main: { chapter: 1, order: 2 } },
    });
    const asPlayer: GameState = { ...locked, profile: 'player' };
    expect(questUnlocked(asPlayer, locked.quests.quest_old_bridge ?? bridge)).toBe(false);
    expect(questsOffered(asPlayer, { map: market, person: 'person_carter' })).toEqual([]);
    expect(questMark(asPlayer, market, 'person_carter')).toBeNull();
    expect(play(asPlayer, { type: 'acceptQuest', quest: 'quest_old_bridge' })).toBe(asPlayer);
    expect(questsOffered(locked, { map: market, person: 'person_carter' })).toHaveLength(1);
    const given = play(locked, { type: 'acceptQuest', quest: 'quest_old_bridge' });
    expect(given.questLog.quest_old_bridge).toBe('active');
    const opened: GameState = {
      ...play(
        locked,
        { type: 'acceptQuest', quest: FIRST },
        { type: 'completeQuest', quest: FIRST },
      ),
      profile: 'player',
    };
    expect(questMark(opened, market, 'person_carter')).toBe('main');
    expect(placeQuestMark(opened, [market])).toBe('main');
    const taken = play(opened, { type: 'acceptQuest', quest: 'quest_old_bridge' });
    expect(currentMainQuest(taken)?.id).toBe('quest_old_bridge');
  });

  it('refuses a quest that requires itself or an unknown one, or a main number out of range', () => {
    const state = startedCampaign();
    const first = state.quests[FIRST];
    if (!first) {
      throw new Error('no quest');
    }
    expect(questFits(state, { ...first, requires: [FIRST] })).toBe(false);
    expect(questFits(state, { ...first, requires: ['quest_nowhere'] })).toBe(false);
    expect(questFits(state, { ...first, main: { chapter: 0, order: 1 } })).toBe(false);
    expect(questFits(state, { ...first, main: { chapter: 1, order: 1.5 } })).toBe(false);
    expect(questFits(state, { ...first, main: { chapter: 1, order: 3 } })).toBe(true);
  });

  it('writes taking, completing and every reward taken in the log', () => {
    const state = done();
    expect(state.log.slice(-2).map((entry) => entry.kind)).toEqual(['quest_taken', 'quest_done']);
    const claimed = play(state, {
      type: 'claimReward',
      character: SAMPLE_CHARACTER,
      quest: FIRST,
      picks: [0],
      merges: [],
    });
    const last = claimed.log.at(-1);
    expect(last?.kind).toBe('reward_taken');
    expect(last?.params).toEqual({ who: 'Nil', name: 'Les cabres de la Font Negra' });
    expect(last?.pieces).toHaveLength(3);
  });

  it('lets only the master expire a reward', () => {
    const state = done();
    const expire: Action = { type: 'expireReward', character: SAMPLE_CHARACTER, quest: FIRST };
    const asPlayer = { ...state, profile: 'player' as const };
    expect(play(asPlayer, expire)).toBe(asPlayer);
    expect(rewardsOf(play(state, expire), SAMPLE_CHARACTER)).toEqual([]);
  });

  it('keeps quests in the save, and brings them to campaigns from before', () => {
    const state = done();
    expect(restoreState(serializeState(state))).toEqual(state);
    const { quests: _, questLog: __, rewards: ___, ...older } = state;
    const market = older.maps.map_riudarenes_market;
    if (!market) {
      throw new Error('no market');
    }
    const without = {
      ...older,
      maps: {
        ...older.maps,
        map_riudarenes_market: {
          ...market,
          people: market.people.filter((person) => !person.id.startsWith('person_')),
        },
      },
    };
    const restored = restoreState(JSON.stringify({ version: 53, state: without }));
    expect(restored?.quests).toEqual({});
    const upgraded = restored && withNewContent(restored);
    expect(
      Object.values(upgraded?.quests ?? {}).filter((quest) => quest.guild === undefined),
    ).toHaveLength(11);
    expect(
      upgraded?.maps.map_riudarenes_market?.people.some((each) => each.id === 'person_shepherd'),
    ).toBe(true);
  });
});

describe('the room a reward needs (four-player playtest)', () => {
  it('leaves out a weapon that goes into an empty weapon slot', () => {
    const state = startedCampaign();
    const nil = state.characters[SAMPLE_CHARACTER];
    if (!nil) {
      throw new Error('no character');
    }
    const weapon = Object.values(state.weapons)[0];
    const piece = weapon ? ({ kind: 'weapon', weapon: weapon.id, gems: [] } as const) : null;
    const emptied = { ...nil, weapons: nil.weapons.map(() => null) };
    const coin = { kind: 'gem', gem: 'gem_money_copper' } as const;
    const left = worn(state, emptied, piece ? [piece, coin] : [coin]).incoming;
    expect(left).toEqual([coin]);
  });
});
