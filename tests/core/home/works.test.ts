import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { dustCost, workOf } from '../../../src/core/home/works.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const dust = (gem: string, count: number): Piece[] =>
  Array.from({ length: count }, () => ({ kind: 'gem', gem }));

function atHome(bank: (Piece | null)[], chest: (Piece | null)[] = [], alchemy = 1): GameState {
  const started = withoutStations(startedCampaign());
  const being = started.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  const ready: GameState = {
    ...started,
    home: { levels: { alchemy }, earned: [] },
    chest: [...chest, ...started.chest].slice(0, started.chest.length),
    characters: { ...started.characters, [being.id]: { ...being, bank } },
  };
  return play(ready, {
    type: 'startFight',
    map: VEIN_HOME,
    characters: [SAMPLE_CHARACTER],
    monsters: [],
    exploring: true,
  });
}

const brew = (recipe: string): Action => ({
  type: 'startWork',
  character: SAMPLE_CHARACTER,
  recipe,
});
const collect: Action = { type: 'collectWork', character: SAMPLE_CHARACTER, room: 'alchemy' };
const later = (state: GameState, minutes: number): GameState => ({
  ...state,
  journey: { ...state.journey, time: state.journey.time + minutes },
});
const bankOf = (state: GameState) => state.characters[SAMPLE_CHARACTER]?.bank ?? [];

describe('recipes at home (S 20)', () => {
  it('cost a little under the shop price, in dust of the piece’s colour', () => {
    const state = atHome([null]);
    expect(dustCost(state, { kind: 'gem', gem: 'gem_consumable_potion' })).toEqual([1]);
    expect(dustCost(state, { kind: 'gem', gem: 'gem_consumable_potion_green' })).toEqual([0, 1]);
  });

  it('take the dust, wait for the game clock, then give the piece to whoever picks it up', () => {
    const started = play(atHome([...dust('gem_dust_white', 1), null, null]), brew('potion_white'));
    expect(workOf(started, 'alchemy')?.recipe).toBe('potion_white');
    expect(bankOf(started).filter(Boolean)).toEqual([]);
    expect(play(started, collect)).toBe(started);
    const done = play(later(started, 8 * 60), collect);
    expect(bankOf(done)).toContainEqual({ kind: 'gem', gem: 'gem_consumable_potion' });
    expect(workOf(done, 'alchemy')).toBeUndefined();
  });

  it('take dust from the house chest too', () => {
    const started = play(atHome([null, null], dust('gem_dust_white', 1)), brew('potion_white'));
    expect(workOf(started, 'alchemy')).toBeDefined();
    expect(started.chest.filter(Boolean)).toEqual([]);
  });

  it('need the room’s level, the dust and a free table', () => {
    const rich = [...dust('gem_dust_blue', 4), null];
    expect(workOf(play(atHome(rich), brew('potion_blue')), 'alchemy')).toBeUndefined();
    expect(workOf(play(atHome([null]), brew('potion_white')), 'alchemy')).toBeUndefined();
    const busy = play(atHome([...dust('gem_dust_white', 4), null]), brew('potion_white'));
    expect(play(busy, brew('potion_white'))).toBe(busy);
  });

  it('work only in the Racó', () => {
    const away = { ...atHome([...dust('gem_dust_white', 2)]), fight: null };
    expect(play(away, brew('potion_white'))).toBe(away);
  });

  it('need the worker beside the alchemy table once the house has one', () => {
    const started = startedCampaign();
    const being = started.characters[SAMPLE_CHARACTER];
    if (!being) {
      throw new Error('no character');
    }
    const terrace = play(
      {
        ...started,
        home: { levels: { alchemy: 1 }, earned: [] },
        characters: {
          ...started.characters,
          [being.id]: { ...being, bank: [...dust('gem_dust_white', 1), null] },
        },
      },
      {
        type: 'startFight',
        map: 'map_vein_home_top',
        characters: [SAMPLE_CHARACTER],
        monsters: [],
        exploring: true,
      },
    );
    const placed = (tile: { x: number; y: number }) =>
      play(terrace, { type: 'moveFighter', fighter: 'fighter_1', to: tile, free: true });
    expect(workOf(play(placed({ x: 20, y: 20 }), brew('potion_white')), 'alchemy')).toBeUndefined();
    expect(workOf(play(placed({ x: 27, y: 14 }), brew('potion_white')), 'alchemy')).toBeDefined();
  });
});
