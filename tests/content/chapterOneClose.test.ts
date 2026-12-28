import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { joinedGroup } from '../../src/core/decisions/decisions.ts';
import { personOn } from '../../src/core/map/people.ts';
import { promptsOf } from '../../src/core/quests/prompts.ts';
import { questFits, sayingOf } from '../../src/core/quests/quests.ts';
import {
  chapterEnded,
  chaptersEnded,
  runningStep,
  sceneFits,
} from '../../src/core/scenes/scenes.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';

const COUNCIL = 'scene_riudarenes_council';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function decided(mode: 'videogame' | 'role', choices: Readonly<Record<string, string>>): GameState {
  const base = play(
    { ...sampleCampaign(), profile: 'master' as const },
    { type: 'acceptQuest', quest: 'quest_old_mine' },
  );
  const decisions = Object.fromEntries(
    Object.entries(base.decisions).map(([id, decision]) => [
      id,
      choices[id] ? { ...decision, status: 'closed' as const, chosen: choices[id] } : decision,
    ]),
  );
  return { ...base, decisions, playMode: mode };
}

const ARGUMENT = ['uproar', 'oriol', 'simo', 'ferran', 'oriol_back', 'simo_back', 'ferran_back'];

const handIn: Action = { type: 'completeQuest', quest: 'quest_old_mine' };

function walkUntilStuck(state: GameState): GameState[] {
  const seen = [state];
  let now = state;
  while (now.sceneRun && seen.length < 100) {
    const next = play(now, { type: 'sceneNext' });
    if (next.sceneRun?.step === now.sceneRun.step) {
      break;
    }
    now = next;
    seen.push(now);
  }
  return seen;
}

function momentsOf(steps: readonly GameState[]): (string | undefined)[] {
  const ids = steps.map((each) => each.sceneRun?.step?.replace(/_\d+$/, ''));
  return ids.filter((id, index) => index === 0 || id !== ids[index - 1]);
}

function chooseGroup(state: GameState, group: string): GameState {
  return play(state, { type: 'closeDecision', decision: 'decision_valley_group', option: group });
}

describe('the close of chapter 1 (answers 608 A to 612 A)', () => {
  const state = sampleCampaign();

  it('is a council at Estanyol after the Mina Vella, with the Vena Blava as a very dangerous optional quest', () => {
    const council = state.scenes[COUNCIL];
    expect(council && sceneFits(state, council)).toBe(true);
    expect(council?.after).toBe('quest_old_mine');
    const vein = state.quests.quest_blue_vein;
    expect(vein && questFits(state, vein)).toBe(true);
    expect(vein?.main).toBeUndefined();
    const place = state.places.place_blue_vein;
    expect(place?.sign).toBe('danger');
    expect(state.places.place_hermitage?.sign).toBe('refuge');
    expect(state.maps.map_blue_vein?.secrets.some((secret) => secret.id === 'secret_warning')).toBe(
      true,
    );
  });

  it.each([
    [{ decision_engolidor_side: 'order', decision_engolidor_end: 'finish' }, ['dead', 'card_dead']],
    [
      { decision_engolidor_side: 'balance', decision_engolidor_end: 'spare' },
      ['alive', 'card_alive'],
    ],
    [{ decision_engolidor_side: 'rupture' }, ['freed', 'card_freed']],
    [{}, ['plain', 'card_plain']],
  ])(
    'ends the chapter on its own story, then the three groups argue as hard whatever the party did (%o)',
    (choices, middle) => {
      const steps = walkUntilStuck(play(decided('videogame', choices), handIn));
      expect(momentsOf(steps)).toEqual(['gather', ...middle, ...ARGUMENT, 'force', 'choose']);
      const card = steps.find((each) => each.sceneRun?.step.startsWith('card_'));
      expect(card && chapterEnded(runningStep(card))).toBe(1);
      const asked = steps.at(-1);
      expect(asked && chaptersEnded(asked)).toEqual([1]);
      expect(asked?.decisions.decision_valley_group?.status).toBe('open');
      expect(asked?.questLog.quest_weavers_door).toBeUndefined();
    },
  );

  it.each([
    ['order', 'door_order'],
    ['balance', 'door_balance'],
    ['rupture', 'door_rupture'],
  ])(
    'lets the party join any group, whose leader gives the door (answers 902 A to 906 A: %s)',
    (group, door) => {
      const choices = { decision_engolidor_side: 'order', decision_engolidor_end: 'finish' };
      const asked = walkUntilStuck(play(decided('videogame', choices), handIn)).at(-1) as GameState;
      const joined = chooseGroup(asked, group);
      const steps = walkUntilStuck(joined);
      expect(momentsOf(steps)).toEqual(['choose', door, 'warn', undefined]);
      const after = steps.at(-1) as GameState;
      expect(joinedGroup(after)).toBe(group);
      expect(after.reputation[group as 'order']).toBe(30);
      expect(
        (['order', 'balance', 'rupture'] as const)
          .filter((each) => each !== group)
          .map((each) => after.reputation[each]),
      ).toEqual([-30, -30]);
      expect(after.questLog.quest_blue_vein).toBe('active');
      expect(after.questLog.quest_weavers_door).toBe('active');
      expect(after.places.place_blue_vein?.discovered).toBe(true);
    },
  );

  it('keeps the quarrel to mild insults, between the groups', () => {
    const texts = (state.scenes[COUNCIL]?.steps ?? []).map((step) => step.text).join(' ');
    expect(texts).toMatch(/gamarussos/);
    expect(texts).toMatch(/cap de suro/);
    expect(texts).not.toMatch(/collons|merda|fill de puta|cabró/i);
  });

  it('waits for the master in role mode', () => {
    const done = play(decided('role', {}), handIn);
    expect(done.sceneRun).toBeNull();
    expect(promptsOf(done).some((prompt) => prompt.kind === 'scene')).toBe(true);
  });

  it('makes the valley talk about what the party did', () => {
    const spared = decided('videogame', { decision_engolidor_end: 'spare' });
    const simo = personOn(spared, 'map_hermitage', 'person_1');
    expect(simo && sayingOf(spared, 'map_hermitage', simo)).toContain('cicle');
  });
});
