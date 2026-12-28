import { describe, expect, it } from 'vitest';
import type { Person } from '../../../src/core/map/people.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { topicsFit } from '../../../src/core/talk/topics.ts';
import { lineOf, openTopics, voiceShown } from '../../../src/core/talk/voices.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MAP = 'map_riudarenes_market';

function shepherd(state: GameState): Person {
  const person = state.maps[MAP]?.people.find((each) => each.id === 'person_shepherd');
  if (!person) {
    throw new Error('no shepherd');
  }
  return person;
}

const role = (): GameState => ({ ...startedCampaign(), playMode: 'role', profile: 'master' });

describe('what a person says (answers 416 A and 417 A)', () => {
  it('starts hidden from players in role play, and the master shows or hides it', () => {
    const state = role();
    const player = { ...state, profile: 'player' as const };
    expect(voiceShown(player, MAP, 'person_shepherd')).toBe(false);
    expect(voiceShown(state, MAP, 'person_shepherd')).toBe(true);
    expect(voiceShown({ ...player, playMode: 'videogame' }, MAP, 'person_shepherd')).toBe(true);
    const shown = reduce(state, {
      type: 'showVoice',
      map: MAP,
      person: 'person_shepherd',
      shown: true,
    });
    expect(voiceShown({ ...shown, profile: 'player' }, MAP, 'person_shepherd')).toBe(true);
    expect(
      reduce(player, { type: 'showVoice', map: MAP, person: 'person_shepherd', shown: true }),
    ).toBe(player);
  });

  it('says what the master writes now, shows it and writes it in the log', () => {
    const said = reduce(role(), {
      type: 'sayNow',
      map: MAP,
      person: 'person_shepherd',
      line: ' Les cabres no tornen. ',
    });
    expect(lineOf(said, MAP, shepherd(said))).toBe('Les cabres no tornen.');
    expect(voiceShown({ ...said, profile: 'player' }, MAP, 'person_shepherd')).toBe(true);
    expect(said.log.at(-1)).toMatchObject({
      kind: 'said',
      params: { words: 'Les cabres no tornen.' },
    });
    const state = role();
    expect(reduce(state, { type: 'sayNow', map: MAP, person: 'person_shepherd', line: '  ' })).toBe(
      state,
    );
  });

  it('offers topics, some only once a quest is done', () => {
    const state = role();
    const person: Person = {
      ...shepherd(state),
      topics: [
        { id: 'a', title: 'La vall', text: 'Fa fred.' },
        { id: 'b', title: 'El boc', text: 'Ja no hi és.', after: 'quest_black_spring' },
      ],
    };
    expect(topicsFit(person.topics ?? [])).toBe(true);
    const player = { ...state, profile: 'player' as const };
    expect(openTopics(player, person).map((topic) => topic.id)).toEqual(['a']);
    const done = {
      ...player,
      questLog: { ...player.questLog, quest_black_spring: 'done' as const },
    };
    expect(openTopics(done, person).map((topic) => topic.id)).toEqual(['a', 'b']);
    expect(topicsFit([{ id: 'x', title: ' ', text: 'Hola' }])).toBe(false);
  });
});
