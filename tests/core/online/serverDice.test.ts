import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import { seatOf } from '../../../src/core/online/seats.ts';
import { withServerDice } from '../../../src/core/online/serverDice.ts';
import { playAt } from '../../../src/core/online/table.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const HIGHEST = () => 0.999;

describe('dice rolled by the server (Platforms 2.2)', () => {
  it('replaces every face a client sends with its own roll', () => {
    const roll: Action = {
      type: 'roll',
      roll: {
        who: 'Nil',
        at: 1,
        reason: '',
        spec: { count: 2, sides: 6, modifier: 0 },
        faces: [1, 1],
      },
    };
    expect(withServerDice(roll, HIGHEST)).toMatchObject({ roll: { faces: [6, 6] } });
    const attack = {
      type: 'attack',
      fighter: 'fighter_1',
      choice: { kind: 'bare' },
      target: { x: 1, y: 1 },
      face: 1,
      at: 1,
      reason: '',
    } as unknown as Action;
    expect(withServerDice(attack, HIGHEST)).toMatchObject({ face: 20 });
    expect(
      withServerDice({ type: 'rollInitiative', faces: { a: 1, b: 2 }, at: 1, reason: '' }, HIGHEST),
    ).toMatchObject({ faces: { a: 20, b: 20 } });
    expect(withServerDice({ type: 'endTurn', spots: { foe: 1 } }, HIGHEST)).toEqual({
      type: 'endTurn',
      spots: { foe: 20 },
    });
    expect(withServerDice({ type: 'endTurn' }, HIGHEST)).toEqual({ type: 'endTurn' });
    const odd = {
      type: 'roll',
      roll: {
        who: 'Nil',
        at: 1,
        reason: '',
        spec: { count: 1e9, sides: 6, modifier: 0 },
        faces: [],
      },
    } as Action;
    expect(withServerDice(odd, HIGHEST)).toBe(odd);
  });

  it('is what ends up in the campaign, whatever the player sent', () => {
    const begun = startedCampaign();
    const nil = begun.characters[SAMPLE_CHARACTER];
    const seat = seatOf('nil');
    if (!nil || !seat) {
      throw new Error('missing Nil');
    }
    const table = {
      shared: {
        ...begun,
        characters: { ...begun.characters, [SAMPLE_CHARACTER]: { ...nil, player: 'nil' } },
      },
      personal: {},
    };
    const outcome = playAt(
      table,
      seat,
      {
        type: 'roll',
        roll: {
          who: 'Nil',
          at: 5,
          reason: '',
          spec: { count: 1, sides: 20, modifier: 0 },
          faces: [1],
        },
      },
      () => {},
      HIGHEST,
    );
    expect(outcome.kind === 'changed' && outcome.table.shared.rolls.at(-1)?.faces).toEqual([20]);
  });
});
