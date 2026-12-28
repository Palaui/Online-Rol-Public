import { describe, expect, it } from 'vitest';
import type { WarnedAttack } from '../../../src/core/fight/boss.ts';
import type { Fight, Fighter } from '../../../src/core/fight/fight.ts';
import { nextWarned, WARNED_STRUCK } from '../../../src/core/fight/warnings.ts';
import { withHealthChange } from '../../../src/core/state/fightState.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const ANGRY = 'monster_alpha_wolf';
const CUB = 'monster_wolf_cub';
const FIRST: WarnedAttack = { kind: 'ring', every: 1, damage: 4, reach: 1 };
const SECOND: WarnedAttack = { kind: 'flood', every: 1, damage: 4, reach: 4 };

function campaign(): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const wolf = state.monsters[WOLF] as Monster;
  const angry = state.monsters[ANGRY] as Monster;
  return {
    ...state,
    monsters: {
      ...state.monsters,
      [WOLF]: {
        ...wolf,
        boss: { warned: [FIRST, SECOND], phases: [{ below: 50, becomes: ANGRY }] },
      },
      [ANGRY]: {
        ...angry,
        boss: {
          warned: [FIRST, SECOND],
          summon: { template: CUB, count: 1, every: 4, most: 1 },
        },
      },
    },
  };
}

const bossOf = (state: GameState) =>
  (state.fight as Fight).fighters.find((each) => each.side === 'foes' && !each.summoner) as Fighter;

describe('a boss that changes form starts the new one fresh (answer 761 A)', () => {
  it('begins with the first warned attack of the new form and calls its helper at the next round', () => {
    const started = reduce(campaign(), {
      type: 'startFight',
      map: 'map_riudarenes_arena',
      characters: Object.keys(campaign().characters),
      monsters: [{ template: WOLF, count: 1 }],
    });
    const fight = started.fight as Fight;
    const boss = bossOf(started);
    const struckOnce = {
      ...started,
      fight: {
        ...fight,
        round: 1,
        fighters: fight.fighters.map((each) =>
          each.id === boss.id ? { ...each, cooldowns: { [WARNED_STRUCK]: 1 } } : each,
        ),
      },
    };
    expect(nextWarned(struckOnce, bossOf(struckOnce))).toEqual(SECOND);
    const hurt = withHealthChange(struckOnce, struckOnce.fight, boss.id, 9);
    const changed = { ...hurt.state, fight: hurt.fight };
    expect(bossOf(changed).source).toEqual({ kind: 'monster', template: ANGRY });
    expect(nextWarned(changed, bossOf(changed))).toEqual(FIRST);
    const next = reduce(
      { ...changed, fight: { ...changed.fight, turn: -1, round: 2 } },
      {
        type: 'rollInitiative',
        faces: Object.fromEntries(changed.fight.fighters.map((each) => [each.id, 10])),
        at: 0,
        reason: '',
      },
    );
    const cubs = (next.fight as Fight).fighters.filter((each) => each.summoner === boss.id);
    expect(cubs).toHaveLength(1);
  });
});
