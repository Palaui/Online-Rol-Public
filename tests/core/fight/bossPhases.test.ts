import { describe, expect, it } from 'vitest';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import { withHealthChange } from '../../../src/core/state/fightState.ts';
import type { GameState, Monster } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const ANGRY = 'monster_alpha_wolf';

function withBoss(boss: Monster['boss']): GameState {
  const state = { ...startedCampaign(), profile: 'master' as const };
  const wolf = state.monsters[WOLF] as Monster;
  return { ...state, monsters: { ...state.monsters, [WOLF]: { ...wolf, boss } } };
}

function fightWith(state: GameState, count: number): GameState {
  return reduce(state, {
    type: 'startFight',
    map: 'map_riudarenes_arena',
    characters: Object.keys(state.characters),
    monsters: [{ template: WOLF, count }],
  });
}

const foes = (fight: Fight) => fight.fighters.filter((each) => each.side === 'foes');

function hurt(state: GameState, id: string, wounds: number): GameState {
  const fight = state.fight as Fight;
  const changed = withHealthChange(state, fight, id, wounds);
  return { ...changed.state, fight: changed.fight };
}

describe('boss phases and bonds (Mechanics 5.18)', () => {
  it('turns a boss into its next form once its health falls to the share', () => {
    const state = fightWith(withBoss({ phases: [{ below: 50, becomes: ANGRY }] }), 1);
    const boss = foes(state.fight as Fight)[0];
    if (!boss) {
      throw new Error('no boss');
    }
    const most = fighterHealth(state, boss).most;
    const scratched = hurt(state, boss.id, 1);
    expect(foes(scratched.fight as Fight)[0]?.source).toEqual({ kind: 'monster', template: WOLF });
    const halved = hurt(state, boss.id, Math.ceil(most / 2));
    const changed = foes(halved.fight as Fight)[0];
    expect(changed?.source).toEqual({ kind: 'monster', template: ANGRY });
    expect(changed?.origin).toBe(WOLF);
    const down = hurt(halved, boss.id, 99);
    expect((down.fight as Fight).defeated).toEqual([ANGRY, WOLF]);
  });

  it('enrages a bonded foe at the next round when its partner fell, unless both fell together', () => {
    const state = fightWith(withBoss({ bond: ANGRY }), 2);
    const [one, two] = foes(state.fight as Fight);
    if (!one || !two) {
      throw new Error('no twins');
    }
    const roll = (now: GameState) =>
      reduce(now, {
        type: 'rollInitiative',
        faces: Object.fromEntries((now.fight as Fight).fighters.map((each) => [each.id, 10])),
        at: 0,
        reason: '',
      });
    const alone = roll(hurt(state, one.id, 99));
    expect(
      foes(alone.fight as Fight).map((each) =>
        each.source.kind === 'monster' ? each.source.template : '',
      ),
    ).toEqual([WOLF, ANGRY]);
    expect(alone.log.some((entry) => entry.kind === 'boss_changed')).toBe(true);
    const together = roll(hurt(hurt(state, one.id, 99), two.id, 99));
    expect(
      foes(together.fight as Fight).map((each) =>
        each.source.kind === 'monster' ? each.source.template : '',
      ),
    ).toEqual([WOLF, WOLF]);
  });
});
