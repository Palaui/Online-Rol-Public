import { describe, expect, it } from 'vitest';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { roamer } from '../../../src/core/state/roam.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const GRETA = 'character_greta';

function exploring(): GameState {
  const state: GameState = { ...startedCampaign(), profile: 'master', playMode: 'videogame' };
  return reduce(state, {
    type: 'startFight',
    map: 'map_hunter_hut',
    characters: Object.keys(state.characters),
    monsters: [],
    exploring: true,
  });
}

describe('who a player carries while exploring (videogame playtest: every tab said «Portes Nil»)', () => {
  it('carries the player’s own character until they tap another', () => {
    const state = { ...exploring(), profile: 'player' as const, selected: GRETA };
    const fight = state.fight;
    expect(fight).not.toBeNull();
    if (!fight) {
      return;
    }
    const carried = roamer(state, fight, null);
    expect(carried?.source).toEqual({ kind: 'character', id: GRETA });
    const tapped = fight.fighters.find(
      (each) => each.source.kind === 'character' && each.source.id !== GRETA,
    );
    expect(roamer(state, fight, tapped?.id ?? null)?.id).toBe(tapped?.id);
  });
});
