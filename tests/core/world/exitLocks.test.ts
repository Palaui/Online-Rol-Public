import { describe, expect, it } from 'vitest';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { exitUsable } from '../../../src/core/state/fightPlaces.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { exitLocked, lockingQuest } from '../../../src/core/world/exitLocks.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const CAVE = 'map_bat_cave';
const QUEST = 'quest_guild_bat_mother';

function besideTheDoor(profile: GameState['profile']): GameState {
  const explored = reduce(
    { ...startedCampaign(), profile: 'master' },
    {
      type: 'startFight',
      map: CAVE,
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    },
  );
  const fight = explored.fight;
  if (!fight) {
    throw new Error('no exploration');
  }
  return {
    ...explored,
    profile,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each, index) =>
        index === 0 ? { ...each, tile: { x: 33, y: 9 } } : each,
      ),
    },
  };
}

describe('doors that cannot open yet (answer 489 A)', () => {
  it('keeps the Mare’s chamber shut until the party has her mission', () => {
    const state = besideTheDoor('player');
    const door = state.maps[CAVE]?.exits.find((exit) => exit.to === 'map_bat_mother');
    const user = state.fight?.fighters[0];
    if (!door || !user || !state.fight) {
      throw new Error('no door');
    }
    expect(exitLocked(state, door)).toBe(true);
    expect(lockingQuest(state, door)?.id).toBe(QUEST);
    expect(exitUsable(state, state.fight, user, door.tile)).toBeNull();
    const taken: GameState = { ...state, questLog: { ...state.questLog, [QUEST]: 'active' } };
    expect(exitLocked(taken, door)).toBe(false);
    expect(exitUsable(taken, state.fight, user, door.tile)).toEqual(door);
    const master = besideTheDoor('master');
    expect(master.fight && exitUsable(master, master.fight, user, door.tile)).toEqual(door);
  });

  it('keeps what a door needs in the map text', () => {
    const cave = startedCampaign().maps[CAVE] as BattleMap;
    const read = readMapText(mapToText(cave));
    expect(typeof read === 'object' && read.exits?.some((exit) => exit.needs === QUEST)).toBe(true);
  });
});
