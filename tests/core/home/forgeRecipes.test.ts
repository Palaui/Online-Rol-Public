import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { recipesFor, SLOT_RECIPE, workOf } from '../../../src/core/home/works.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const dust = (gem: string, count: number): Piece[] =>
  Array.from({ length: count }, () => ({ kind: 'gem', gem }));

function atForge(level: number, bank: (Piece | null)[]): GameState {
  const started = withoutStations(startedCampaign());
  const being = started.characters[SAMPLE_CHARACTER];
  if (!being) {
    throw new Error('no character');
  }
  return play(
    {
      ...started,
      home: { levels: { forge: level }, earned: [] },
      characters: { ...started.characters, [being.id]: { ...being, bank } },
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

const later = (state: GameState, minutes: number): GameState => ({
  ...state,
  journey: { ...state.journey, time: state.journey.time + minutes },
});
const bankOf = (state: GameState) => state.characters[SAMPLE_CHARACTER]?.bank ?? [];
const collect: Action = { type: 'collectWork', character: SAMPLE_CHARACTER, room: 'forge' };

describe('the forge’s recipes (answers 564, 570, 571 A, 578)', () => {
  it('forge every weapon but the unique ones, each from the level of its rarity', () => {
    const recipes = recipesFor(atForge(1, []), 'forge');
    const ids = recipes.map((recipe) => recipe.id);
    expect(ids).not.toContain('weapon:weapon_engolidor_tongue');
    expect(ids).not.toContain('weapon:weapon_bandit_knife');
    expect(recipes.find((recipe) => recipe.id === 'weapon:weapon_old_sword')?.level).toBe(1);
    expect(recipes.find((recipe) => recipe.id === 'weapon:weapon_chain_blue')?.level).toBe(3);
  });

  it('make a family weapon with the gems its family brings', () => {
    const forged = play(atForge(3, [...dust('gem_dust_blue', 6), null]), {
      type: 'startWork',
      character: SAMPLE_CHARACTER,
      recipe: 'weapon:weapon_chain_blue',
    });
    const done = play(later(forged, 4 * 24 * 60), collect);
    const chain = bankOf(done).find((piece) => piece?.kind === 'weapon');
    expect(chain?.kind === 'weapon' && chain.gems.every((gem) => gem !== null)).toBe(true);
  });

  it('give a weapon one more empty slot, once in its life', () => {
    const sword: Piece = { kind: 'weapon', weapon: 'weapon_short_sword', gems: [null, null] };
    const start: Action = {
      type: 'startWork',
      character: SAMPLE_CHARACTER,
      recipe: SLOT_RECIPE,
      piece: 0,
    };
    const working = play(atForge(2, [sword, ...dust('gem_dust_green', 6), null]), start);
    expect(bankOf(working)[0]).toBeNull();
    const done = play(later(working, 72 * 60), collect);
    const slotted = bankOf(done).find((piece) => piece?.kind === 'weapon');
    expect(slotted).toEqual({ ...sword, gems: [null, null, null], extraSlot: true });
    const again = atForge(2, [slotted ?? null, ...dust('gem_dust_green', 6)]);
    expect(workOf(play(again, start), 'forge')).toBeUndefined();
  });

  it('need the forge at level 2 to add a slot', () => {
    const sword: Piece = { kind: 'weapon', weapon: 'weapon_short_sword', gems: [null, null] };
    const low = atForge(1, [sword, ...dust('gem_dust_green', 6)]);
    expect(
      workOf(
        play(low, {
          type: 'startWork',
          character: SAMPLE_CHARACTER,
          recipe: SLOT_RECIPE,
          piece: 0,
        }),
        'forge',
      ),
    ).toBeUndefined();
  });
});
