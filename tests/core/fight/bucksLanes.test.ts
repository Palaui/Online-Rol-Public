import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight, Fighter } from '../../../src/core/fight/fight.ts';
import type { BattleMap, Tile } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MAP = 'map_black_spring';

function fighterOf(fight: Fight, character: string): Fighter {
  const found = fight.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === character,
  );
  if (!found) {
    throw new Error(`no fighter for ${character}`);
  }
  return found;
}

describe('the party bot and the bucks’ warned lanes (answer 736, Marc: «si els bots deixen que un boss amb un sol atac telegrafiat els impacti… clarament moriran»)', () => {
  it('does not walk into a corridor where both bucks line up and no side tile is out of their lanes', () => {
    const started = reduce(
      { ...startedCampaign(), profile: 'master' as const },
      { type: 'startFight', map: MAP, characters: ['character_berta'], monsters: [] },
    );
    const fight = started.fight as Fight;
    const berta = fighterOf(fight, 'character_berta');
    const keep = new Set(['35,4', '35,5']);
    const placed: GameState = {
      ...started,
      fight: {
        ...fight,
        fighters: fight.fighters
          .filter((each) => each.side === 'party' || keep.has(`${each.tile.x},${each.tile.y}`))
          .map((each) => (each.id === berta.id ? { ...each, tile: { x: 22, y: 6 } } : each)),
      },
    };
    const faces = Object.fromEntries(
      (placed.fight as Fight).fighters.map((each) => [each.id, each.id === berta.id ? 20 : 1]),
    );
    const ready = reduce(placed, { type: 'rollInitiative', faces, at: 0, reason: '' });
    const plan = planTurn(ready, ready.fight as Fight, ready.maps[MAP] as BattleMap);
    const end: Tile = plan.move ?? { x: 22, y: 6 };
    const trapped = end.x > 22 && (end.y === 4 || end.y === 5);
    expect(trapped).toBe(false);
  });
});
