import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { chestSize, nextUpgrade } from '../../../src/core/home/home.ts';
import { homeLevel } from '../../../src/core/home/homeLevels.ts';
import { coinValue } from '../../../src/core/shops/shops.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const crowns = (count: number) =>
  Array.from({ length: count }, () => ({ kind: 'gem' as const, gem: 'gem_money_crown' }));

function atHome(rich: boolean, guilds = 0): GameState {
  const started = startedCampaign();
  const being = started.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  const funded: GameState = {
    ...started,
    reputation: { ...started.reputation, guilds },
    characters: {
      ...started.characters,
      [being.id]: { ...being, bank: rich ? crowns(6) : [null, null, null, null] },
    },
  };
  return play(funded, {
    type: 'startFight',
    map: VEIN_HOME,
    characters: [SAMPLE_CHARACTER],
    monsters: [],
    exploring: true,
  });
}

const build = (room: 'storage' | 'forge' | 'alchemy' | 'garden' | 'kitchen'): Action => ({
  type: 'buildHome',
  character: SAMPLE_CHARACTER,
  room,
});

describe('the Racó’s rooms (S 20)', () => {
  it('start empty, at level 0', () => {
    const home = atHome(false);
    expect(homeLevel(home, 'forge')).toBe(0);
    expect(nextUpgrade(home, 'forge')?.level).toBe(1);
  });

  it('are bought in the Racó with the buyer’s coins, at once', () => {
    const built = play(atHome(true), build('alchemy'));
    expect(homeLevel(built, 'alchemy')).toBe(1);
    const worth = (state: GameState) =>
      (state.characters[SAMPLE_CHARACTER]?.bank ?? []).reduce(
        (sum, piece) => sum + coinValue(state, piece),
        0,
      );
    expect(worth(atHome(true)) - worth(built)).toBe(nextUpgrade(atHome(true), 'alchemy')?.price);
  });

  it('cannot be bought away from home or without the coins', () => {
    const away = { ...atHome(true), fight: null };
    expect(homeLevel(play(away, build('alchemy')), 'alchemy')).toBe(0);
    expect(homeLevel(play(atHome(false), build('alchemy')), 'alchemy')).toBe(0);
  });

  it('ask for a guild rank on the higher levels', () => {
    const levelOne = play(atHome(true), build('forge'));
    expect(homeLevel(play(levelOne, build('forge')), 'forge')).toBe(1);
    const ranked = { ...levelOne, reputation: { ...levelOne.reputation, guilds: 5 } };
    expect(homeLevel(play(ranked, build('forge')), 'forge')).toBe(2);
  });

  it('cost nothing once earned as a reward', () => {
    const earned = play(atHome(false), { type: 'earnHome', room: 'garden', level: 1 });
    expect(nextUpgrade(earned, 'garden')?.earned).toBe(true);
    const built = play(earned, build('garden'));
    expect(homeLevel(built, 'garden')).toBe(1);
    expect(built.home.earned).toEqual([]);
  });

  it('grow the house chest with the storage', () => {
    const home = atHome(true);
    const built = play(home, build('storage'));
    expect(built.chest.length).toBe(home.chest.length + 4);
    expect(chestSize(built)).toBe(built.chest.length);
  });

  it('are set or given only by the master', () => {
    const player = { ...atHome(false), profile: 'player' as const };
    expect(
      homeLevel(play(player, { type: 'setHomeLevel', room: 'kitchen', level: 2 }), 'kitchen'),
    ).toBe(0);
    const master = play(atHome(false), { type: 'setHomeLevel', room: 'kitchen', level: 9 });
    expect(homeLevel(master, 'kitchen')).toBe(3);
  });
});
