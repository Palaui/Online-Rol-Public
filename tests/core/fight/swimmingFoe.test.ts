import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import { currentFighter, type Fight, type Fighter } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const PARTY = ['character_nil', 'character_lluc', 'character_greta', 'character_berta'];
const LAKE = 'map_old_mine_lake';
const IN_THE_WATER = { x: 10, y: 7 };

function fighterOf(fight: Fight, character: string): Fighter {
  const found = fight.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character,
  );
  if (!found) {
    throw new Error(`no fighter for ${character}`);
  }
  return found;
}

function nilFirst(placed: Record<string, Tile>): GameState {
  const started = reduce(
    { ...startedCampaign(), profile: 'master' },
    { type: 'startFight', map: LAKE, characters: PARTY, monsters: [] },
  );
  const fight = started.fight as Fight;
  const moved = [
    ...Object.entries(placed).map(([character, to]) => ({
      id: fighterOf(fight, character).id,
      to,
    })),
    ...fight.fighters
      .filter((each) => each.side === 'foes')
      .map((each) => ({ id: each.id, to: IN_THE_WATER })),
  ].reduce(
    (state, { id, to }) => reduce(state, { type: 'moveFighter', fighter: id, to, free: true }),
    started,
  );
  const nil = fighterOf(fight, 'character_nil').id;
  const faces = Object.fromEntries(
    (moved.fight as Fight).fighters.map((each) => [each.id, each.id === nil ? 20 : 1]),
  );
  return reduce(moved, { type: 'rollInitiative', faces, at: 0, reason: '' });
}

describe('the bots go to the shore of a foe out in the water (answer 764 A)', () => {
  it('walks Nil toward the Engolidor swimming in the middle of the lake', () => {
    const state = nilFirst({
      character_nil: { x: 3, y: 2 },
      character_lluc: { x: 3, y: 3 },
      character_greta: { x: 8, y: 3 },
      character_berta: { x: 3, y: 5 },
    });
    const fight = state.fight as Fight;
    expect(currentFighter(fight)?.source).toEqual({ kind: 'character', id: 'character_nil' });
    const plan = planTurn(state, fight, state.maps[LAKE] as BattleMap);
    expect(plan.move).not.toBeNull();
  });
});
