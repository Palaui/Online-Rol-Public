import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { characterStats, strideOf } from '../../../src/core/character/stats.ts';
import { dustOf } from '../../../src/core/gems/tiers.ts';
import { dustCost, recipeOf, startProblem, workOf } from '../../../src/core/home/works.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, GemPiece, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function passiveOf(state: GameState): GemPiece {
  const gem = Object.values(state.gems).find(
    (each) => each.type === 'playerPassive' && each.rarity === 0,
  );
  if (!gem) {
    throw new Error('no passive gem');
  }
  return { kind: 'gem', gem: gem.id };
}

function atTheBench(level: number, gem?: Piece): GameState {
  const base = withoutStations(startedCampaign());
  const being = base.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  const piece = gem ?? passiveOf(base);
  const needs = dustCost(base, { ...piece, kind: 'gem', honed: 'initiative' } as Piece);
  const paid = needs.flatMap((count, rarity) => {
    const dust = dustOf(base, rarity);
    return dust ? Array.from({ length: count }, () => ({ kind: 'gem' as const, gem: dust })) : [];
  });
  const bank = being.bank.map((_, slot) => (slot === 0 ? piece : (paid[slot - 1] ?? null)));
  return play(
    {
      ...base,
      home: { ...base.home, levels: { jewellery: level } },
      characters: { ...base.characters, [being.id]: { ...being, bank, passives: [] } },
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

const hone: Action = {
  type: 'startWork',
  character: SAMPLE_CHARACTER,
  recipe: 'hone:initiative',
  piece: 0,
};

describe('honing a gem at the jewellery (S 20, answers 590 and 591)', () => {
  it('needs the jewellery at level 2', () => {
    const recipe = recipeOf(atTheBench(1), 'hone:initiative');
    expect(recipe && startProblem(atTheBench(1), SAMPLE_CHARACTER, recipe, 0)).toBe('level');
    expect(recipe && startProblem(atTheBench(2), SAMPLE_CHARACTER, recipe, 0)).toBeNull();
  });

  it('gives +1 to one stat for good, after the game time', () => {
    const started = play(atTheBench(2), hone);
    const work = workOf(started, 'jewellery');
    expect(work?.piece).toMatchObject({ honed: 'initiative' });
    const later = {
      ...started,
      journey: { ...started.journey, time: work?.ready ?? 0 },
    };
    const done = play(later, {
      type: 'collectWork',
      character: SAMPLE_CHARACTER,
      room: 'jewellery',
    });
    const being = done.characters[SAMPLE_CHARACTER];
    const gem = being?.bank.find((piece) => piece?.kind === 'gem' && piece.honed);
    expect(gem).toMatchObject({ honed: 'initiative' });
    if (!being || gem?.kind !== 'gem') {
      throw new Error('no honed gem');
    }
    const plain = { ...being, passives: [{ kind: 'gem' as const, gem: gem.gem }] };
    const worn = { ...being, passives: [gem] };
    expect(
      characterStats(done, worn).initiative.value - characterStats(done, plain).initiative.value,
    ).toBe(1);
    expect(isGameState(done)).toBe(true);
  });

  it('only once in the gem’s life, and never a skill gem', () => {
    const state = atTheBench(2);
    const honed = { ...passiveOf(state), honed: 'perception' as const };
    const recipe = recipeOf(state, 'hone:initiative');
    expect(recipe && startProblem(atTheBench(2, honed), SAMPLE_CHARACTER, recipe, 0)).toBe(
      'no_gem',
    );
    const skill = Object.values(state.gems).find((gem) => gem.type === 'skill');
    const skillPiece: Piece = { kind: 'gem', gem: skill?.id ?? '' };
    expect(recipe && startProblem(atTheBench(2, skillPiece), SAMPLE_CHARACTER, recipe, 0)).toBe(
      'no_gem',
    );
  });

  it('hones precision and damage from level 3, a unique effect from level 4 (Marc: «precisió, dany… efectes únics com ignorar terreny difícil»)', () => {
    for (const [recipe, level] of [
      ['hone:armourClassReduction', 3],
      ['hone:damage', 3],
      ['hone:sureFooted', 4],
    ] as const) {
      const found = recipeOf(atTheBench(level), recipe);
      expect([
        recipe,
        found && startProblem(atTheBench(level - 1), SAMPLE_CHARACTER, found, 0),
      ]).toEqual([recipe, 'level']);
      expect([
        recipe,
        found && startProblem(atTheBench(level), SAMPLE_CHARACTER, found, 0),
      ]).toEqual([recipe, null]);
    }
  });

  it('a sure-footed gem lets its bearer cross difficult ground at full pace', () => {
    const state = atTheBench(4);
    const being = state.characters[SAMPLE_CHARACTER];
    if (!being) {
      throw new Error('no character');
    }
    const plain = passiveOf(state);
    expect(strideOf(state, { ...being, passives: [plain] })).toBe('walking');
    const sure = { ...plain, honed: 'sureFooted' as const };
    expect(strideOf(state, { ...being, passives: [sure] })).toBe('sureFooted');
    expect(
      isGameState({
        ...state,
        characters: { ...state.characters, [being.id]: { ...being, passives: [sure] } },
      }),
    ).toBe(true);
  });
});
