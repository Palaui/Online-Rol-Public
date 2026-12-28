import { describe, expect, it } from 'vitest';
import { dustOf } from '../../../src/core/gems/tiers.ts';
import { unfixDust, unfixProblem } from '../../../src/core/home/jewellery.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { fixedGems } from '../../../src/core/state/jewellers.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { VEIN_HOME } from '../../../src/core/world/vein.ts';
import { startedCampaign } from '../../content/startingParty.ts';
import { withoutStations } from './homeKit.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function atTheBench(level: number, dust: boolean, stations = false) {
  const base = startedCampaign();
  const [id, being] =
    Object.entries(base.characters).find(([, each]) => fixedGems(base, each).length > 0) ?? [];
  const from = being && fixedGems(base, being)[0];
  if (!id || !being || !from) {
    throw new Error('nobody with a fixed gem');
  }
  const needs = unfixDust(base, id, from);
  const paid: Piece[] = dust
    ? needs.flatMap((count, rarity) => {
        const gem = dustOf(base, rarity);
        return gem ? Array.from({ length: count }, () => ({ kind: 'gem' as const, gem })) : [];
      })
    : [];
  const bank = being.bank.map((_, slot) => paid[slot] ?? null);
  const ready: GameState = {
    ...(stations ? base : withoutStations(base)),
    home: { ...base.home, levels: { jewellery: level } },
    characters: { ...base.characters, [id]: { ...being, bank } },
  };
  const state = play(ready, {
    type: 'startFight',
    map: VEIN_HOME,
    characters: [id],
    monsters: [],
    exploring: true,
  });
  const action = { type: 'unfixAtHome', character: id, from } as const;
  return { state, id, from, action };
}

describe('the Racó’s jewellery (S 20, answer 585)', () => {
  it('takes a fixed gem out of a weapon into the bank, paid with dust', () => {
    const { state, id, from, action } = atTheBench(1, true);
    const weapon = state.characters[id]?.weapons[from.index];
    const gem = weapon?.kind === 'weapon' ? weapon.gems[from.gem] : null;
    const done = play(state, action);
    const after = done.characters[id];
    const stripped = after?.weapons[from.index];
    expect(stripped?.kind === 'weapon' ? stripped.gems[from.gem] : 'missing').toBeNull();
    expect(after?.bank.filter((piece) => piece !== null)).toEqual([gem]);
  });

  it('needs the room built and the dust', () => {
    const empty = atTheBench(0, true);
    expect(unfixProblem(empty.state, empty.action)).toBe('level');
    const poor = atTheBench(1, false);
    expect(unfixProblem(poor.state, poor.action)).toBe('dust');
  });

  it('is done beside the bench in the west wing', () => {
    const far = atTheBench(1, true, true);
    expect(unfixProblem(far.state, far.action)).toBe('not_here');
    const beside = play(far.state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 14, y: 19 },
      free: true,
    });
    expect(unfixProblem(beside, far.action)).toBeNull();
  });
});
