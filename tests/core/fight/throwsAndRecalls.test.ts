import { describe, expect, it } from 'vitest';
import { planTurn } from '../../../src/core/fight/bot.ts';
import type { Fight } from '../../../src/core/fight/fight.ts';
import { forgedWeapon } from '../../../src/core/gems/merging.ts';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const WOLF = 'monster_grey_wolf';
const THROWER = 'character_berta';
const SPEAR = 'weapon_returning_spear_blue';
const WIDTH = 12;
const HEIGHT = 5;

function placed(thrown: boolean): { state: GameState; fight: Fight; map: BattleMap } {
  const base = startedCampaign();
  const spear = base.weapons[SPEAR];
  const berta = base.characters[THROWER];
  const arena = base.maps.map_riudarenes_arena as BattleMap;
  if (!spear || !berta) {
    throw new Error('missing pieces');
  }
  const {
    floors: _,
    explored: __,
    ...plain
  } = {
    ...arena,
    id: 'map_test_throw',
    width: WIDTH,
    height: HEIGHT,
    tiles: '.'.repeat(WIDTH * HEIGHT),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    props: [],
    decor: [],
    found: {},
    sprung: [],
  };
  const campaign: GameState = {
    ...base,
    maps: { ...base.maps, [plain.id]: plain },
    characters: {
      ...base.characters,
      [THROWER]: { ...berta, weapons: [forgedWeapon(spear), null] },
    },
  };
  const started = reduce(campaign, {
    type: 'startFight',
    map: plain.id,
    characters: Object.keys(campaign.characters),
    monsters: [{ template: WOLF, count: 1 }],
  });
  const fight = started.fight as Fight;
  const wolf = fight.fighters.find((each) => each.side === 'foes');
  const thrower = fight.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === THROWER,
  );
  if (!wolf || !thrower) {
    throw new Error('no fighters');
  }
  const others = fight.fighters.filter((each) => each.side === 'party' && each !== thrower);
  const arranged: Fight = {
    ...fight,
    round: 2,
    order: [thrower.id, wolf.id, ...others.map((each) => each.id)],
    turn: 0,
    fighters: fight.fighters.map((each) => {
      if (each.id === wolf.id) {
        return { ...each, tile: thrown ? { x: 6, y: 0 } : { x: 6, y: 2 }, rootedRound: 2 };
      }
      if (each.id === thrower.id) {
        return {
          ...each,
          tile: { x: 2, y: 2 },
          rootedRound: 2,
          ...(thrown ? { thrown: { weapon: 0, tile: { x: 6, y: 4 } } } : {}),
        };
      }
      return { ...each, tile: { x: 0, y: others.indexOf(each) } };
    }),
  };
  return { state: { ...started, fight: arranged }, fight: arranged, map: plain };
}

const effectOf = (state: GameState, skill: number | null | undefined) =>
  skill === null || skill === undefined
    ? null
    : state.gems[state.weapons[SPEAR]?.gems[skill] ?? '']?.skill.effect;

describe('a party bot with a returning spear (answers 518 A, 519 A)', () => {
  it('throws it at a foe out of reach, as a player would', () => {
    const { state, fight, map } = placed(false);
    const plan = planTurn(state, fight, map);
    const choice = plan.attack?.choice;
    expect(choice?.kind === 'weapon' ? effectOf(state, choice.skill) : null).toBe('throw');
  });

  it('calls it back when nothing better can be done', () => {
    const { state, fight, map } = placed(true);
    const plan = planTurn(state, fight, map);
    const choice = plan.attack?.choice;
    expect(choice?.kind === 'weapon' ? effectOf(state, choice.skill) : null).toBe('recall');
  });
});
