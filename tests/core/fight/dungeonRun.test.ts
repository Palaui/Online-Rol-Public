import { describe, expect, it } from 'vitest';
import { referenceParty } from '../../../src/content/referenceParty.ts';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { healthOf } from '../../../src/core/character/health.ts';
import { estimateDungeon, runDungeon } from '../../../src/core/fight/dungeonRun.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { seededRandom } from '../../../src/core/random.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';

function withEmptyRooms(): GameState {
  const party = referenceParty();
  const room = (id: string) => mapFromText(id, { name: id, rows: ['.......', '.......'] });
  const nil = party.characters[SAMPLE_CHARACTER];
  if (!nil) {
    throw new Error('missing Nil');
  }
  return {
    ...party,
    characters: { ...party.characters, [SAMPLE_CHARACTER]: { ...nil, wounds: 10 } },
    maps: { ...party.maps, first: room('first'), second: room('second') },
  };
}

const woundsOf = (state: GameState) => state.characters[SAMPLE_CHARACTER]?.wounds;

describe('a whole dungeon run (Content 3.2)', () => {
  it('carries the wounds from room to room, and the one short rest heals half', () => {
    const state = withEmptyRooms();
    const nil = state.characters[SAMPLE_CHARACTER];
    const most = nil ? healthOf(state, nil).most : 0;
    const walked = runDungeon(
      state,
      Object.keys(state.characters),
      [{ map: 'first' }, { map: 'second' }],
      seededRandom(1),
    );
    expect(walked).toMatchObject({ cleared: true, rooms: 2 });
    expect(woundsOf(walked.state)).toBe(10);
    const rested = runDungeon(
      state,
      Object.keys(state.characters),
      [{ map: 'first', restAfter: true }, { map: 'second' }],
      seededRandom(1),
    );
    expect(woundsOf(rested.state)).toBe(Math.max(0, 10 - Math.ceil(most / 2)));
  });

  it('stops where the party falls and counts how far it got', () => {
    const state = withEmptyRooms();
    const fallen = Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [
        id,
        { ...character, wounds: healthOf(state, character).most },
      ]),
    );
    const odds = estimateDungeon(
      { ...state, characters: fallen },
      Object.keys(state.characters),
      [{ map: 'first' }, { map: 'second' }],
      seededRandom(1),
      3,
    );
    expect(odds).toEqual({ clearRate: 0, rooms: 0, reached: [0, 0] });
  });
});
