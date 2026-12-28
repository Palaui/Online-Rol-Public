import { describe, expect, it } from 'vitest';
import {
  deliverable,
  guildReward,
  guildWorkAbove,
  type Quest,
  questStatus,
  questsOffered,
} from '../../../src/core/quests/quests.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MARKET = 'map_riudarenes_market';
const BOARD = { map: MARKET, person: 'person_guild_board' };
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function mission(id: string, guild: number): Quest {
  return {
    id,
    name: `Missió ${id}`,
    description: 'Abatre una bèstia.',
    giver: BOARD,
    reveals: [],
    rewards: { simple: [], choices: [] },
    steps: [
      { id: 'beat', text: 'Abatre-la', check: { kind: 'beaten', template: 'monster_grey_wolf' } },
    ],
    guild,
  };
}

function withMissions(): GameState {
  return play(
    { ...startedCampaign(), profile: 'master' },
    ...[mission('guild_f', 0), mission('guild_f_plus', 1), mission('guild_e', 2)].map(
      (quest): Action => ({ type: 'saveQuest', quest }),
    ),
  );
}

const asPlayer = (state: GameState): GameState => ({ ...state, profile: 'player' });
const offered = (state: GameState) =>
  questsOffered(state, BOARD)
    .map((quest) => quest.id)
    .filter((id) => id.startsWith('guild_'))
    .sort();

describe('guild missions on the boards (Mechanics 4.10)', () => {
  it('shows players only the missions of their rank and below, and says there is more work above', () => {
    const state = asPlayer(withMissions());
    expect(offered(state)).toEqual(['guild_f']);
    expect(guildWorkAbove(state)).toBe(true);
    expect(play(state, { type: 'acceptQuest', quest: 'guild_f_plus' })).toBe(state);
    expect(questStatus(play(state, { type: 'acceptQuest', quest: 'guild_f' }), 'guild_f')).toBe(
      'active',
    );
    const higher = play(withMissions(), { type: 'shiftReputation', faction: 'guilds', amount: 5 });
    expect(offered(asPlayer(higher))).toEqual(['guild_f', 'guild_f_plus']);
  });

  it('is never offered by other people, and every board shows the same missions', () => {
    const state = asPlayer(withMissions());
    expect(
      questsOffered(state, { map: MARKET, person: 'person_mayor' }).some(
        (quest) => quest.guild !== undefined,
      ),
    ).toBe(false);
    const second = play(withMissions(), {
      type: 'saveQuest',
      quest: { ...mission('guild_other', 0), name: 'Una altra' },
    });
    expect(questsOffered(asPlayer(second), BOARD).map((quest) => quest.id)).toContain(
      'guild_other',
    );
  });

  it('gives reputation by the party rank when it is done: 3, then 2 one rank below', () => {
    const done = play(
      withMissions(),
      { type: 'acceptQuest', quest: 'guild_f' },
      { type: 'completeQuest', quest: 'guild_f' },
    );
    expect(done.reputation.guilds).toBe(3);
    const atFPlus = play(done, { type: 'shiftReputation', faction: 'guilds', amount: 3 });
    const fPlus = atFPlus.quests.guild_f;
    expect(fPlus && guildReward(atFPlus, { ...fPlus, id: 'x' })).toBe(2);
    const second = play(
      atFPlus,
      { type: 'acceptQuest', quest: 'guild_f_plus' },
      { type: 'completeQuest', quest: 'guild_f_plus' },
    );
    expect(second.reputation.guilds).toBe(9);
  });

  it('is handed in at a board in the videogame', () => {
    const ready = play(
      withMissions(),
      { type: 'acceptQuest', quest: 'guild_f' },
      { type: 'tickQuestStep', quest: 'guild_f', step: 'beat', done: true },
      {
        type: 'startFight',
        map: MARKET,
        characters: Object.keys(startedCampaign().characters),
        monsters: [],
        exploring: true,
      },
    );
    const at = (x: number, y: number): GameState => {
      const fight = ready.fight;
      if (!fight) {
        throw new Error('no exploration');
      }
      return {
        ...ready,
        profile: 'player',
        playMode: 'videogame',
        fight: {
          ...fight,
          fighters: fight.fighters.map((each, index) =>
            index === 0 ? { ...each, tile: { x, y } } : each,
          ),
        },
      };
    };
    const quest = ready.quests.guild_f as Quest;
    expect(deliverable(at(2, 2), quest)).toBe(false);
    expect(deliverable(at(18, 9), quest)).toBe(true);
    expect(play(at(18, 9), { type: 'completeQuest', quest: 'guild_f' }).reputation.guilds).toBe(3);
  });

  it('asks the master nothing when the party reads the board', () => {
    const ready = play(withMissions(), {
      type: 'startFight',
      map: MARKET,
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    });
    const fight = ready.fight;
    if (!fight) {
      throw new Error('no exploration');
    }
    const beside: GameState = {
      ...ready,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each, index) =>
          index === 0 ? { ...each, tile: { x: 18, y: 9 } } : each,
        ),
      },
    };
    const read = play(beside, { type: 'talkTo', map: MARKET, person: 'person_guild_board' });
    expect((read.prompts ?? []).some((prompt) => prompt.kind === 'says')).toBe(false);
  });

  it('keeps the rank of a mission in the save', () => {
    const state = withMissions();
    expect(restoreState(serializeState(state))?.quests.guild_e?.guild).toBe(2);
  });
});
