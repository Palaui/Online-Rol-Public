import { describe, expect, it } from 'vitest';
import { fightResult, isResting } from '../../../src/core/fight/fight.ts';
import { afterTurnOf } from '../../../src/core/fight/vanishing.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { closingType } from '../../../src/core/online/machine.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function hall(): GameState {
  const base = arena();
  return play(
    {
      ...base,
      maps: {
        ...base.maps,
        hall: mapFromText('hall', {
          name: 'Hall',
          rows: ['........#.......', '........#.......', '........#.......', '........#.......'],
        }),
      },
    },
    { type: 'placeFoe', map: 'hall', tile: { x: 3, y: 1 }, template: 'wolf' },
    { type: 'placeFoe', map: 'hall', tile: { x: 14, y: 2 }, template: 'wolf' },
    { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
    { type: 'beginCombat' },
  );
}

function felled(state: GameState, id: string): GameState {
  const fight = state.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  return {
    ...state,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each) => (each.id === id ? { ...each, wounds: 99 } : each)),
      defeated: [...fight.defeated, 'wolf'],
    },
  };
}

describe('an encounter inside an exploration (Mechanics 5.16)', () => {
  it('only brings in the foes near the party, and goes back to exploring when they fall', () => {
    const combat = hall();
    const [, near, far] = combat.fight?.fighters ?? [];
    expect(near && isResting(near)).toBe(false);
    expect(far && isResting(far)).toBe(true);
    const won = felled(combat, near?.id ?? '');
    expect(won.fight && fightResult(won, won.fight)).toBe('won');
    expect(play(won, { type: 'endFight', pieces: [], rolls: [] }).fight).toBeNull();
    const back = play(won, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.fight?.exploring).toBe(true);
    expect(back.fight?.fighters.some((each) => isResting(each))).toBe(false);
    expect(back.fight?.fighters).toHaveLength(3);
    expect(back.progress.beaten).toEqual(['wolf']);
    expect(back.progress.wonMaps).toEqual([]);
  });

  it('ends when the last foe in sight falls, leaving the hidden ones lurking', () => {
    const base = arena();
    const combat = play(
      {
        ...base,
        maps: {
          ...base.maps,
          hall: mapFromText('hall', { name: 'Hall', rows: ['................'] }),
        },
      },
      { type: 'placeFoe', map: 'hall', tile: { x: 3, y: 0 }, template: 'wolf' },
      { type: 'placeFoe', map: 'hall', tile: { x: 5, y: 0 }, template: 'wolf', hidden: 14 },
      { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
      { type: 'beginCombat' },
    );
    const won = felled(combat, 'fighter_2');
    expect(won.fight && fightResult(won, won.fight)).toBe('won');
    const back = play(won, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.fight?.exploring).toBe(true);
    expect(back.fight?.fighters.find((each) => each.id === 'fighter_3')?.hidden).toBe(14);
  });

  it('wins the map when the last group falls', () => {
    const combat = felled(felled(hall(), 'fighter_2'), 'fighter_3');
    const back = play(combat, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.fight?.exploring).toBe(true);
    expect(back.progress.wonMaps).toEqual(['hall']);
  });

  it('brings in the nearest foe when the master begins a combat with none near', () => {
    const base = arena();
    const far = play(
      {
        ...base,
        maps: {
          ...base.maps,
          long: mapFromText('long', {
            name: 'Long',
            rows: ['....................', '....................'],
          }),
        },
      },
      { type: 'placeFoe', map: 'long', tile: { x: 19, y: 0 }, template: 'wolf' },
      { type: 'placeFoe', map: 'long', tile: { x: 15, y: 1 }, template: 'wolf' },
      { type: 'startFight', map: 'long', characters: [HERO], monsters: [], exploring: true },
      { type: 'beginCombat' },
    );
    const resting = far.fight?.fighters.filter((each) => isResting(each)).map((each) => each.tile);
    expect(resting).toEqual([]);
    expect(far.fight && fightResult(far, far.fight)).toBeNull();
  });

  it('keeps the party on the map to explore it when a fight is won', () => {
    const base = arena();
    const combat = play(
      {
        ...base,
        maps: {
          ...base.maps,
          hall: mapFromText('hall', { name: 'Hall', rows: ['................'] }),
        },
      },
      { type: 'placeFoe', map: 'hall', tile: { x: 3, y: 0 }, template: 'wolf' },
      { type: 'startFight', map: 'hall', characters: [HERO], monsters: [] },
    );
    const won = felled(combat, 'fighter_2');
    expect(won.fight && closingType(won)).toBe('endEncounter');
    const back = play(won, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.fight?.exploring).toBe(true);
    expect(back.fight?.map).toBe('hall');
    expect(back.progress.wonMaps).toEqual(['hall']);
  });

  it('does not bring back the foes of a won map', () => {
    const won = felled(felled(hall(), 'fighter_2'), 'fighter_3');
    const back = play(
      won,
      { type: 'endEncounter', pieces: [], rolls: [] },
      { type: 'endFight', pieces: [], rolls: [] },
      { type: 'startFight', map: 'hall', characters: [HERO], monsters: [], exploring: true },
    );
    expect(back.fight?.fighters.filter((each) => each.side === 'foes')).toEqual([]);
  });

  it('cannot go back to exploring while the near foes still stand', () => {
    const combat = hall();
    expect(play(combat, { type: 'endEncounter', pieces: [], rolls: [] })).toBe(combat);
  });
});

describe('a foe that carries a map (answer 426)', () => {
  it('shows the place it leads to once it falls', () => {
    const combat = hall();
    const wolf = combat.monsters.wolf;
    if (!wolf) {
      throw new Error('no wolf');
    }
    const hideout = {
      id: 'place_hideout',
      name: 'Amagatall',
      kind: 'camp' as const,
      tile: { x: 1, y: 1 },
      description: '',
      notes: '',
      discovered: false,
      maps: [],
    };
    const carrying: GameState = {
      ...combat,
      monsters: { ...combat.monsters, wolf: { ...wolf, reveals: ['place_hideout'] } },
      places: { place_hideout: hideout },
    };
    expect(play(carrying, { type: 'endTurn' }).places.place_hideout?.discovered).toBe(false);
    const won = felled(carrying, combat.fight?.fighters[1]?.id ?? '');
    const back = play(won, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.places.place_hideout?.discovered).toBe(true);
  });
});

describe('a foe that vanishes (answers 432 and 515 A)', () => {
  it('leaves at the end of its second turn, with no loot and nobody else touched', () => {
    const combat = hall();
    const wolf = combat.monsters.wolf;
    const fight = combat.fight;
    const foe = fight?.fighters.find((each) => each.side === 'foes');
    if (!wolf || !fight || !foe) {
      throw new Error('no wolf');
    }
    const fading: GameState = {
      ...combat,
      monsters: { ...combat.monsters, wolf: { ...wolf, vanishes: 2 } },
    };
    const first = afterTurnOf(fading, fight, foe.id);
    expect(first.gone).toBe(false);
    expect(first.fight.fighters.find((each) => each.id === foe.id)?.turnsTaken).toBe(1);
    const second = afterTurnOf(fading, first.fight, foe.id);
    expect(second.gone).toBe(true);
    expect(second.fight.fighters.map((each) => each.id)).not.toContain(foe.id);
    expect(second.fight.order).not.toContain(foe.id);
    expect(second.fight.defeated).toEqual(fight.defeated);
    expect(afterTurnOf(combat, fight, foe.id)).toEqual({ fight, gone: false });
  });

  it('ends its turn as any other, says so in the log and passes the turn on', () => {
    const begun = hall();
    const combat = play(begun, {
      type: 'rollInitiative',
      faces: Object.fromEntries((begun.fight?.fighters ?? []).map((each) => [each.id, 10])),
      at: 1,
      reason: '',
    });
    const wolf = combat.monsters.wolf;
    const fight = combat.fight;
    const foe = fight?.fighters.find((each) => each.side === 'foes' && !each.resting);
    if (!wolf || !fight || !foe) {
      throw new Error('no wolf');
    }
    const onFoe = (state: GameState): GameState => {
      const now = state.fight;
      return now ? { ...state, fight: { ...now, turn: now.order.indexOf(foe.id) } } : state;
    };
    const fading = onFoe({
      ...combat,
      monsters: { ...combat.monsters, wolf: { ...wolf, vanishes: 2 } },
    });
    const once = play(fading, { type: 'endTurn' });
    const twice = play(onFoe(once), { type: 'endTurn' });
    expect(twice.fight?.fighters.some((each) => each.id === foe.id)).toBe(false);
    expect(twice.log.at(-1)?.kind).toBe('vanished');
    expect(twice.fight?.order[twice.fight.turn]).not.toBe(foe.id);
  });
});
