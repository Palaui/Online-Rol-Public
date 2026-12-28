import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { stylesFor } from '../../../src/core/character/look.ts';
import { dustOf } from '../../../src/core/gems/tiers.ts';
import {
  craftableLooks,
  craftDust,
  craftLevel,
  craftProblem,
} from '../../../src/core/home/jewellery.ts';
import { ownsLook } from '../../../src/core/shops/shops.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function atTheBench(level: number, look: string): GameState {
  const base = withoutStations(startedCampaign());
  const being = base.characters[SAMPLE_CHARACTER];
  const wanted = base.looks[look];
  if (!being || !wanted) {
    throw new Error('no character or look');
  }
  const paid: Piece[] = craftDust(wanted).flatMap((count, rarity) => {
    const dust = dustOf(base, rarity);
    return dust ? Array.from({ length: count }, () => ({ kind: 'gem' as const, gem: dust })) : [];
  });
  const bank = being.bank.map((_, slot) => paid[slot] ?? null);
  return play(
    {
      ...base,
      home: { ...base.home, levels: { jewellery: level } },
      characters: { ...base.characters, [being.id]: { ...being, bank } },
    },
    {
      type: 'startFight',
      map: VEIN_HOME,
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    },
  );
}

const craft = (look: string): Action => ({ type: 'craftLook', character: SAMPLE_CHARACTER, look });

describe('portrait looks made at the jewellery (answers 590 A, 592 A)', () => {
  it('asks more jewellery for rarer looks: white and green at 1, blue and purple at 2', () => {
    expect([0, 1, 2, 3, 4].map(craftLevel)).toEqual([1, 1, 2, 2, 3]);
    const looks = craftableLooks(startedCampaign());
    expect(looks.length).toBeGreaterThanOrEqual(20);
    expect(looks.every((look) => look.kind !== 'face')).toBe(true);
  });

  it('makes a look for its dust, and it is there for everyone, even who comes later', () => {
    const state = atTheBench(1, 'look_square');
    const done = play(state, craft('look_square'));
    const being = done.characters[SAMPLE_CHARACTER];
    expect(being?.bank.filter((piece) => piece !== null)).toEqual([]);
    const everyone = Object.values(done.characters);
    expect(everyone.length).toBeGreaterThan(1);
    for (const each of everyone) {
      expect([each.id, stylesFor(done, each, 'icon')]).toEqual([
        each.id,
        expect.arrayContaining(['square']),
      ]);
      expect([each.id, ownsLook(done, each.id, 'look_square')]).toEqual([each.id, true]);
    }
    if (!being) {
      throw new Error('no character');
    }
    const newcomer = { ...being, id: 'newcomer', owned: [] };
    expect(stylesFor(done, newcomer, 'icon')).toContain('square');
    expect(craftProblem(done, SAMPLE_CHARACTER, 'look_square')).toBe('owned');
    expect(play(done, craft('look_square'))).toBe(done);
  });

  it('needs the level for the rarity, the dust and the bench', () => {
    expect(
      craftProblem(
        atTheBench(1, 'look_background_twinkle'),
        SAMPLE_CHARACTER,
        'look_background_twinkle',
      ),
    ).toBe('level');
    expect(
      craftProblem(
        atTheBench(2, 'look_background_twinkle'),
        SAMPLE_CHARACTER,
        'look_background_twinkle',
      ),
    ).toBeNull();
    const poor = atTheBench(2, 'look_square');
    expect(craftProblem(poor, SAMPLE_CHARACTER, 'look_ruby')).toBe('dust');
    const away = { ...poor, fight: null };
    expect(craftProblem(away, SAMPLE_CHARACTER, 'look_square')).toBe('not_here');
  });
});
