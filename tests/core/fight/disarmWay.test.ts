import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import { withFound } from '../../../src/core/map/secrets.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MAP = 'map_bat_cave';
const WIRE = { x: 34, y: 11 };

describe('a known trap that closes the only way (playtest: the Cova dels Ratpenats fight never ended)', () => {
  it('is disarmed by the party bot instead of being treated as a wall', () => {
    const base: GameState = { ...startedCampaign(), profile: 'master' };
    const cave = base.maps[MAP] as BattleMap;
    const wire = cave.secrets.find((each) => each.tile.x === WIRE.x && each.tile.y === WIRE.y);
    if (!wire) {
      throw new Error('no wire');
    }
    const found = {
      ...base,
      maps: { ...base.maps, [MAP]: withFound(cave, wire.id, 'character_nil') },
    };
    const started = reduce(found, {
      type: 'startFight',
      map: MAP,
      characters: ['character_nil'],
      monsters: [],
    });
    const fight = started.fight as Fight;
    const nil = fight.fighters.find((each) => each.side === 'party');
    if (!nil) {
      throw new Error('no Nil');
    }
    const below: GameState = {
      ...started,
      fight: {
        ...fight,
        fighters: fight.fighters
          .filter((each) => each.side === 'party' || each.tile.y >= 14)
          .map((each) => (each.id === nil.id ? { ...each, tile: { x: 34, y: 10 } } : each)),
      },
    };
    const faces = Object.fromEntries(
      (below.fight as Fight).fighters.map((each) => [each.id, each.id === nil.id ? 20 : 1]),
    );
    const ready = reduce(below, { type: 'rollInitiative', faces, at: 0, reason: '' });
    const plan = planTurn(ready, ready.fight as Fight, ready.maps[MAP] as BattleMap);
    expect(plan.disarm).toEqual(WIRE);
  });
});
