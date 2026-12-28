import { describe, expect, it } from 'vitest';
import { OLD_MINE_NOTES } from '../../src/content/groupNotes.ts';
import { withNewContent } from '../../src/content/newContent.ts';
import { ORDER_LAKE_ID } from '../../src/content/orderLake.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';

const ORDER_FOES = ['monster_order_soldier', 'monster_order_crossbow', 'monster_order_captain'];

describe('the three endings of the valley (Content 2.0)', () => {
  it('has a lake where the Order’s soldiers are the boss and the Engolidor is not there', () => {
    const state = sampleCampaign();
    const lake = state.maps[ORDER_LAKE_ID];
    expect(lake?.foes.map((foe) => foe.template).sort()).toEqual(
      [
        'monster_order_captain',
        'monster_order_crossbow',
        'monster_order_crossbow',
        'monster_order_soldier',
        'monster_order_soldier',
        'monster_order_soldier',
      ].sort(),
    );
    expect(lake?.foes.every((foe) => foe.template in state.monsters)).toBe(true);
    expect(lake?.secrets.find((secret) => secret.kind === 'chest')?.contents).toContainEqual({
      kind: 'device',
      copies: 3,
    });
    expect(Object.values(state.places).some((place) => place.maps.includes(ORDER_LAKE_ID))).toBe(
      false,
    );
    expect(state.places.place_old_mine?.notes).toContain('El llac de sota (l’Ordre)');
  });

  it('brings the Order’s lake, soldiers and notes to campaigns from before', () => {
    const state = sampleCampaign();
    const mine = state.places.place_old_mine;
    if (!mine) {
      throw new Error('no mine');
    }
    const { [ORDER_LAKE_ID]: _, ...maps } = state.maps;
    const older: GameState = {
      ...state,
      maps,
      monsters: Object.fromEntries(
        Object.entries(state.monsters).filter(([id]) => !ORDER_FOES.includes(id)),
      ),
      places: { ...state.places, [mine.id]: { ...mine, notes: OLD_MINE_NOTES } },
    };
    const upgraded = withNewContent(older);
    expect(ORDER_LAKE_ID in upgraded.maps).toBe(true);
    expect(ORDER_FOES.every((id) => id in upgraded.monsters)).toBe(true);
    expect(upgraded.places.place_old_mine?.notes).toBe(mine.notes);
  });
});
