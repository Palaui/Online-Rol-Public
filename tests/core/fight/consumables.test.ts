import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { gemProblems } from '../../../src/core/gems/editing.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { restProblem } from '../../../src/core/world/rests.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const gem = (id: string): Piece => ({ kind: 'gem', gem: id });

function carrying(pieces: Piece[], wounds = 0) {
  const base: GameState = { ...sampleCampaign(), profile: 'master' };
  const id = Object.keys(base.characters)[0] ?? '';
  const being = base.characters[id];
  if (!being) {
    throw new Error('no character');
  }
  const bank = being.bank.map((_, slot) => pieces[slot] ?? null);
  return {
    state: { ...base, characters: { ...base.characters, [id]: { ...being, bank, wounds } } },
    id,
  };
}

function exploring(state: GameState, id: string, exploring = true) {
  return play(
    state,
    { type: 'startFight', map: 'map_goat_meadow', characters: [id], monsters: [], exploring },
    {
      type: 'rollInitiative',
      faces: { fighter_1: 20, fighter_2: 1, fighter_3: 1, fighter_4: 1 },
      at: 1,
      reason: '',
    },
  );
}

const useBank = (slot: number, target = { x: 0, y: 6 }): Action => ({
  type: 'attack',
  fighter: 'fighter_1',
  choice: { kind: 'bank', slot },
  target,
  face: 10,
  at: 2,
  reason: '',
});

describe('consumables (Mechanics 4.9)', () => {
  it('cast their skill once from the bank, even while exploring, and are spent', () => {
    const { state, id } = carrying([gem('gem_consumable_potion')], 4);
    const used = play(exploring(state, id), useBank(0));
    expect(used.characters[id]?.wounds).toBe(0);
    expect(used.characters[id]?.bank[0]).toBeNull();
  });

  it('renew every skill use with the elixir', () => {
    const { state, id } = carrying([gem('gem_consumable_elixir')]);
    const spent = { ...state, spentUses: { [id]: { gem_skill_shadow_step: 1 } } };
    const used = play(exploring(spent, id), useBank(0));
    expect(used.spentUses[id]).toBeUndefined();
  });

  it('cannot be used to camp in a fight, but let the party rest long anywhere', () => {
    const { state, id } = carrying([gem('gem_consumable_camp_kit')]);
    const fighting = exploring(state, id);
    expect(play(fighting, useBank(0))).toBe(fighting);
    const wild = { ...state, journey: { ...state.journey, place: 'place_old_bridge' } };
    expect(restProblem(wild, 'long', false)).toBeNull();
    const rested = play(wild, { type: 'rest', rest: 'long', force: false });
    expect(rested.characters[id]?.bank[0]).toBeNull();
    const bare = carrying([]).state;
    expect(
      restProblem(
        { ...bare, journey: { ...bare.journey, place: 'place_old_bridge' } },
        'long',
        false,
      ),
    ).toBe('unsafe');
  });

  it('must name a skill gem to cast', () => {
    const state = sampleCampaign();
    const potion = state.gems.gem_consumable_potion;
    if (!potion) {
      throw new Error('no potion');
    }
    const { id: _, ...draft } = potion;
    expect(gemProblems(state, draft, potion.id)).toEqual([]);
    expect(gemProblems(state, { ...draft, casts: null }, potion.id)).toContain('unknown_skill');
    expect(gemProblems(state, { ...draft, casts: 'gem_passive_reflexes' }, potion.id)).toContain(
      'unknown_skill',
    );
  });

  it('starts the fight when one hurts a foe while exploring, like any surprise attack', () => {
    const { state, id } = carrying([gem('gem_consumable_fire_bomb')]);
    const placed = play(exploring(state, id), {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 12, y: 7 },
      free: true,
    });
    const thrown = play(placed, useBank(0, { x: 15, y: 7 }));
    expect(thrown.fight?.exploring).toBe(false);
    expect(thrown.fight?.surprise).toEqual(['fighter_1']);
  });
});
