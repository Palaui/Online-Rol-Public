import { describe, expect, it } from 'vitest';
import type { Fight, Fighter } from '../../../src/core/fight/fight.ts';
import { EVERYONE, withFound } from '../../../src/core/map/secrets.ts';
import { unavailableAt } from '../../../src/core/state/fightPlaces.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const ROCK = { x: 25, y: 18 };

function exploringSpring(found: boolean): { state: GameState; fight: Fight; nil: Fighter } {
  const base: GameState = { ...startedCampaign(), profile: 'player', selected: 'character_nil' };
  const spring = base.maps.map_black_spring;
  if (!spring) {
    throw new Error('no Font Negra');
  }
  const rock = spring.secrets.find((each) => each.kind === 'hanging' && each.tile.x === ROCK.x);
  const maps = {
    ...base.maps,
    map_black_spring: found && rock ? withFound(spring, rock.id, EVERYONE) : spring,
  };
  const state = reduce(
    { ...base, maps, profile: 'master' },
    {
      type: 'startFight',
      map: 'map_black_spring',
      characters: ['character_nil'],
      monsters: [],
      exploring: true,
    },
  );
  const fight = state.fight as Fight;
  const nil = fight.fighters.find((each) => each.side === 'party') as Fighter;
  return { state: { ...state, profile: 'player' }, fight, nil };
}

describe('purple things that cannot be used now say so (Marc, after the videogame playtest)', () => {
  it('a found hanging rock needs a combat', () => {
    const { state, fight, nil } = exploringSpring(true);
    expect(unavailableAt(state, fight, nil, ROCK)).toBe('fight');
    expect(unavailableAt(state, { ...fight, exploring: false }, nil, ROCK)).toBeNull();
  });

  it('an unfound one says nothing, and neither does an empty tile', () => {
    const { state, fight, nil } = exploringSpring(false);
    expect(unavailableAt(state, fight, nil, ROCK)).toBeNull();
    expect(unavailableAt(state, fight, nil, { x: 3, y: 3 })).toBeNull();
  });

  it('an exit locked by a quest the party lacks needs that quest', () => {
    const { state, fight, nil } = exploringSpring(false);
    const spring = state.maps.map_black_spring;
    const quest = Object.keys(state.quests).find((id) => state.questLog[id] === undefined);
    if (!spring || !quest) {
      throw new Error('no setup');
    }
    const exit = { id: 'exit_locked', tile: { x: 4, y: 4 }, to: null, needs: quest };
    const locked: GameState = {
      ...state,
      maps: { ...state.maps, map_black_spring: { ...spring, exits: [...spring.exits, exit] } },
    };
    expect(unavailableAt(locked, fight, nil, exit.tile)).toBe('quest');
    expect(unavailableAt({ ...locked, profile: 'master' }, fight, nil, exit.tile)).toBeNull();
  });
});
