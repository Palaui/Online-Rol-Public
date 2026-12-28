import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { dustOf } from '../../../src/core/gems/tiers.ts';
import { roomStylesUnlocked } from '../../../src/core/home/bedrooms.ts';
import { craftableLooks, craftProblem } from '../../../src/core/home/jewellery.ts';
import { ownsLook } from '../../../src/core/shops/shops.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const NIL = 'character_nil';
const LLUC = 'character_lluc';
const MARKET = 'map_riudarenes_market';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function standingAt(map: string, tile: { x: number; y: number }, bank: GameState['chest']) {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const characters = Object.fromEntries(
    Object.entries(base.characters).map(([id, each]) => [
      id,
      { ...each, bank: each.bank.map((_, slot) => bank[slot] ?? null) },
    ]),
  );
  const exploring = play(
    { ...base, characters },
    { type: 'startFight', map, characters: [NIL, LLUC], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: tile, free: true },
    { type: 'moveFighter', fighter: 'fighter_2', to: { x: tile.x + 1, y: tile.y }, free: true },
  );
  return { ...exploring, profile: 'player' as const, selected: NIL };
}

describe('where room styles come from (answer 596 A)', () => {
  it('sells the white and green ones at the furniture maker of Estanyol, once for the group', () => {
    const state = standingAt(MARKET, { x: 33, y: 7 }, [{ kind: 'gem', gem: 'gem_money_gold' }]);
    const maker = state.maps[MARKET]?.vendors.find((each) => each.name === 'Ramon, el fuster');
    if (!maker) {
      throw new Error('no furniture maker');
    }
    const forest = maker.stock.findIndex(
      (item) => item.piece.kind === 'look' && item.piece.look === 'look_room_forest',
    );
    const buy = (character: string): Action => ({
      type: 'buyFromVendor',
      character,
      vendor: maker.id,
      item: forest,
    });
    const bought = play(state, buy(NIL));
    expect(roomStylesUnlocked(bought)).toEqual(['forest']);
    expect(ownsLook(bought, LLUC, 'look_room_forest')).toBe(true);
    expect(maker.stock.map((item) => (item.piece.kind === 'look' ? item.piece.look : ''))).toEqual([
      'look_room_forest',
      'look_room_library',
    ]);
  });

  it('makes the blue one with three blue dust at one’s own wardrobe, never at the jewellery', () => {
    const base = sampleCampaign();
    const blue = dustOf(base, 2) ?? '';
    const dust = { kind: 'gem' as const, gem: blue };
    const state = standingAt('map_vein_home_upper', { x: 15, y: 19 }, [dust, dust, dust]);
    expect(craftProblem(state, NIL, 'look_room_armoury')).toBeNull();
    const made = play(state, { type: 'craftLook', character: NIL, look: 'look_room_armoury' });
    expect(roomStylesUnlocked(made)).toEqual(['armoury']);
    expect(made.characters[NIL]?.bank.filter((piece) => piece !== null)).toEqual([]);
    expect(craftProblem(made, NIL, 'look_room_armoury')).toBe('owned');
    expect(craftableLooks(base).some((look) => look.kind === 'room')).toBe(false);
  });

  it('gives the purple one for finishing the Vena Blava', () => {
    expect(sampleCampaign().looks.look_room_vein?.reward).toEqual({
      kind: 'place',
      id: 'place_blue_vein',
    });
  });
});
