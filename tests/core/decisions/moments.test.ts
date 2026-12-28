import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../../src/content/newContent.ts';
import { decisionsDue } from '../../../src/core/decisions/decisions.ts';
import { machineActions } from '../../../src/core/online/machine.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const DEAL = 'decision_ferran_deal';
const SIDE = 'decision_engolidor_side';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const words = {
  attack: () => '',
  bareHands: '',
  loot: '',
  initiative: '',
};

const atMine = (mode: GameState['playMode']): GameState => {
  const master = play(
    { ...startedCampaign(), profile: 'master' },
    { type: 'placeParty', place: 'place_old_mine' },
  );
  return { ...master, playMode: mode, profile: mode === 'videogame' ? 'player' : 'master' };
};

const everyoneVotes = (state: GameState, decision: string, option: string) =>
  play(
    state,
    ...Object.keys(state.characters).map(
      (character): Action => ({ type: 'voteDecision', decision, character, option }),
    ),
  );

describe('decisions that open at their moment (Mechanics 4.12)', () => {
  it('come due when the party reaches the moment, and the machine opens them in the videogame', () => {
    expect(decisionsDue(startedCampaign()).map((each) => each.id)).toEqual([]);
    const there = atMine('videogame');
    expect(decisionsDue(there).map((each) => each.id)).toEqual([DEAL]);
    expect(machineActions(there, Math.random, 0, words)).toEqual([
      { type: 'openDecision', decision: DEAL },
    ]);
    const opened = play(there, { type: 'openDecision', decision: DEAL });
    expect(opened.decisions[DEAL]?.status).toBe('open');
    expect(play(there, { type: 'openDecision', decision: SIDE })).toBe(there);
  });

  it('close themselves in the videogame once everyone has voted, and do what the option says', () => {
    const opened = play(atMine('videogame'), { type: 'openDecision', decision: DEAL });
    const dealt = everyoneVotes(opened, DEAL, 'deal');
    expect(dealt.decisions[DEAL]?.status).toBe('closed');
    const templates = (dealt.maps.map_old_mine?.foes ?? []).map((foe) => foe.template);
    expect(templates).not.toContain('monster_bandit');
    expect(templates).not.toContain('monster_slinger');
    expect(templates).toContain('monster_foreman');
  });

  it('wait for the master in a game with a master', () => {
    const there = atMine('role');
    expect(machineActions(there, Math.random, 0, words)).toEqual([]);
    const opened = play(there, { type: 'openDecision', decision: DEAL });
    const voted = everyoneVotes(opened, DEAL, 'fight');
    expect(voted.decisions[DEAL]?.status).toBe('open');
  });

  it('send the party to the Order’s lake when it sides with the Rupturistes', () => {
    const state = play(
      { ...startedCampaign(), profile: 'master' },
      { type: 'openDecision', decision: SIDE },
      { type: 'closeDecision', decision: SIDE, option: 'rupture' },
    );
    expect(state.maps.map_old_mine?.exits.map((exit) => exit.to)).toEqual([
      'map_old_mine_lake_order',
      null,
    ]);
  });

  it('are given their moments in campaigns saved before', () => {
    const state = startedCampaign();
    const { opens: _, ...older } = state.decisions[SIDE] ?? {
      id: SIDE,
      question: '',
      options: [],
      status: 'draft',
      votes: {},
    };
    const upgraded = withNewContent({
      ...state,
      decisions: { [SIDE]: older },
    });
    expect(upgraded.decisions[SIDE]?.opens).toEqual(state.decisions[SIDE]?.opens);
    expect(upgraded.decisions[DEAL]).toBeDefined();
  });
});
