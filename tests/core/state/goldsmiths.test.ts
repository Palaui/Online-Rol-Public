import { describe, expect, it } from 'vitest';
import { canWalk, terrainAt } from '../../../src/core/map/battleMap.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { jewellerNear, rentPrice } from '../../../src/core/state/jewellers.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const MARKET = 'map_riudarenes_market';
const gem = (id: string): Piece => ({ kind: 'gem', gem: id });

function atJoana(bank: (Piece | null)[], near = true): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const nil = base.characters.character_nil as Character;
  const ready = { ...base, characters: { ...base.characters, character_nil: { ...nil, bank } } };
  let state = reduce(ready, {
    type: 'startFight',
    map: MARKET,
    characters: ['character_nil'],
    monsters: [],
    exploring: true,
  });
  const map = state.maps[MARKET];
  const fighter = state.fight?.fighters.find((each) => each.source.kind === 'character');
  if (!map || !fighter) {
    throw new Error('no exploration');
  }
  const spots = near
    ? [
        { x: 18, y: 4 },
        { x: 20, y: 4 },
        { x: 19, y: 5 },
        { x: 18, y: 5 },
        { x: 20, y: 5 },
      ]
    : Array.from({ length: map.width * map.height }, (_, at) => ({
        x: at % map.width,
        y: Math.floor(at / map.width),
      })).filter((tile) => Math.abs(tile.x - 19) + Math.abs(tile.y - 4) > 8);
  const spot = spots.find((tile) => canWalk(terrainAt(map, tile)));
  if (!spot) {
    throw new Error('no free tile');
  }
  state = reduce(state, { type: 'moveFighter', fighter: fighter.id, to: spot, free: true });
  return { ...state, devices: [] };
}

const slot = (index: number) => ({ character: 'character_nil', area: 'bank' as const, index });

describe('goldsmiths rent their devices (answers 401 and 749 C)', () => {
  it('lend the device of 2 for free, and rent the device of 3 for 1 and the device of 4 for 2', () => {
    expect([rentPrice(2), rentPrice(3), rentPrice(4)]).toEqual([0, 1, 2]);
  });

  it('let a party without the device of 3 raise a tier beside them, paying', () => {
    const state = atJoana([
      gem('gem_passive_steady_heart'),
      gem('gem_dust_green'),
      gem('gem_dust_green'),
      gem('gem_money_copper'),
    ]);
    expect(jewellerNear(state, 'character_nil')?.name).toMatch(/Joana/);
    const raised = reduce(state, {
      type: 'tierUp',
      slot: slot(0),
      into: 'gem_passive_firm_heart_green',
      rent: 'person_1',
    });
    expect(raised.characters.character_nil?.bank.filter((each) => each !== null)).toEqual([
      gem('gem_passive_firm_heart_green'),
      gem('gem_money_shard'),
    ]);
    expect(raised.devices).toEqual([]);
  });

  it('let a party merge with a rented device, and refuse far from them or without coins', () => {
    const bank = [
      gem('gem_passive_brave_heart'),
      gem('gem_passive_brave_heart'),
      gem('gem_money_shard'),
    ];
    const merge = {
      type: 'merge',
      character: 'character_nil',
      slots: [
        { area: 'bank', index: 0 },
        { area: 'bank', index: 1 },
      ],
      face: 3,
      at: 1,
      reason: '',
      rent: 'person_1',
    } as const;
    const merged = reduce(atJoana(bank), merge);
    expect(merged.characters.character_nil?.bank.filter((each) => each !== null)).toEqual([
      gem('gem_passive_steady_heart'),
      gem('gem_money_shard'),
    ]);
    expect(merged.devices).toEqual([]);
    const far = atJoana(bank, false);
    expect(reduce(far, merge)).toBe(far);
    const broke = atJoana([bank[0] ?? null, bank[1] ?? null, null]);
    expect(reduce(broke, merge).characters.character_nil?.bank).toContainEqual(
      gem('gem_passive_steady_heart'),
    );
    const shards = atJoana([gem('gem_money_shard'), gem('gem_money_shard'), null]);
    expect(
      reduce(shards, { ...merge, face: 10 }).characters.character_nil?.bank.filter(
        (each) => each !== null,
      ),
    ).toEqual([gem('gem_money_copper')]);
  });
});
