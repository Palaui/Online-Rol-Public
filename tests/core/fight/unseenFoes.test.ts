import { describe, expect, it } from 'vitest';
import { rollsFor } from '../../../src/core/dice/dice.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const CAVE = ['.....#.........', '.....#.........', '.....+.........', '.....#.........'];

function cave(foes: readonly { x: number; y: number }[]): GameState {
  const base = arena();
  const map = { ...mapFromText('cave', { name: 'Cave', rows: CAVE }), style: 'cave' as const };
  const placed = play(
    { ...base, maps: { ...base.maps, cave: map } },
    ...foes.map((tile): Action => ({ type: 'placeFoe', map: 'cave', tile, template: 'wolf' })),
    { type: 'startFight', map: 'cave', characters: [HERO], monsters: [], exploring: true },
  );
  const hero = placed.fight?.fighters.find((each) => each.side === 'party');
  return play(placed, {
    type: 'moveFighter',
    fighter: hero?.id ?? '',
    to: { x: 0, y: 1 },
    free: true,
  });
}

describe('foes the party does not see (answer 458 A)', () => {
  it('does not begin a combat when no foe is in a room with the party', () => {
    const state = cave([{ x: 12, y: 1 }]);
    const begun = play(state, { type: 'beginCombat' });
    expect(begun.fight?.exploring).toBe(true);
  });

  it('keeps an unseen foe’s initiative out of the players’ log, dice and toasts', () => {
    const state = cave([
      { x: 3, y: 1 },
      { x: 4, y: 3 },
    ]);
    const begun = play(state, { type: 'beginCombat' });
    const fight = begun.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const far = fight.fighters.find((each) => each.side === 'foes' && each.tile.x === 4);
    const near = fight.fighters.find((each) => each.side === 'foes' && each.tile.x === 3);
    const hidden = {
      ...begun,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.id === far?.id ? { ...each, tile: { x: 12, y: 0 } } : each,
        ),
      },
    };
    const faces = Object.fromEntries(fight.fighters.map((each) => [each.id, 10]));
    const rolled = play(hidden, { type: 'rollInitiative', faces, at: 9, reason: 'Iniciativa' });
    const lines = rolled.log.slice(hidden.log.length);
    expect(lines.map((each) => each.kind)).toEqual(['initiative_unseen', 'initiative']);
    expect(lines[0]?.secret).toBeUndefined();
    expect(lines[1]?.secret).toBe(true);
    expect(String(lines[0]?.params.order)).toContain(near?.name ?? '?');
    const unseen = rolled.rolls.filter((each) => each.unseen);
    expect(unseen.length).toBeGreaterThan(0);
    expect(rollsFor(rolled.rolls, false).some((each) => each.unseen)).toBe(false);
    expect(rollsFor(rolled.rolls, true).some((each) => each.unseen)).toBe(true);
  });
});
