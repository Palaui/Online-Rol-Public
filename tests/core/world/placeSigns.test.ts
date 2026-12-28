import { describe, expect, it } from 'vitest';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import type { Place, PlaceDraft, PlaceSign } from '../../../src/core/world/places.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const VEIN = 'place_blue_vein';

function saving(state: GameState, draft: PlaceDraft): GameState {
  return reduce(state, { type: 'savePlace', id: VEIN, place: draft });
}

describe('place signs (answer 609 A, Marc: «una sola calavera»)', () => {
  it('keep one sign under the pin, and lose it when cleared', () => {
    const master = { ...startedCampaign(), profile: 'master' as const };
    const vein = master.places[VEIN] as Place;
    const marked = saving(master, { ...vein, sign: 'danger' });
    expect(marked.places[VEIN]?.sign).toBe('danger');
    expect(isGameState(marked)).toBe(true);
    expect(saving(marked, { ...vein, sign: 'refuge' }).places[VEIN]?.sign).toBe('refuge');
    expect(saving(master, { ...vein, sign: 'treasure' as PlaceSign })).toBe(master);
    const { sign: _, ...plain } = marked.places[VEIN] as Place;
    expect(saving(marked, plain).places[VEIN]).not.toHaveProperty('sign');
  });
});
