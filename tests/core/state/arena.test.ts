import { describe, expect, it } from 'vitest';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { closingType } from '../../../src/core/online/machine.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from './testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function ring(): GameState {
  const base = arena();
  const sand = mapFromText('sand', {
    name: 'Arena',
    rows: ['............', '............', '............'],
  });
  const keeper = {
    id: 'person_1',
    name: 'Mestre',
    tile: { x: 1, y: 0 },
    note: '',
    healPrice: 0,
    unfixes: false,
    challenges: [
      {
        id: 'first',
        name: 'Un llop',
        monsters: [{ template: 'wolf', count: 1 }],
        rewards: [{ kind: 'gem' as const, gem: 'tough' }],
      },
      { id: 'second', name: 'Dos llops', monsters: [{ template: 'wolf', count: 2 }], rewards: [] },
    ],
  };
  return play(
    {
      ...base,
      maps: { ...base.maps, sand: { ...sand, people: [keeper] } },
      looks: {
        ...base.looks,
        laurel: {
          id: 'laurel',
          name: 'Llorer',
          kind: 'icon',
          style: 'crown',
          reward: { kind: 'arena', id: 'first' },
        },
      },
    },
    { type: 'startFight', map: 'sand', characters: [HERO], monsters: [], exploring: true },
  );
}

function hurtFoes(state: GameState): GameState {
  const fight = state.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  return {
    ...state,
    fight: {
      ...fight,
      fighters: fight.fighters.map((each) =>
        each.side === 'foes' ? { ...each, wounds: 99 } : each,
      ),
      defeated: fight.fighters.flatMap((each) =>
        each.side === 'foes' && each.source.kind === 'monster' ? [each.source.template] : [],
      ),
    },
  };
}

function hurtParty(state: GameState): GameState {
  const hero = state.characters[HERO];
  if (!hero) {
    throw new Error('no hero');
  }
  return { ...state, characters: { ...state.characters, [HERO]: { ...hero, wounds: 99 } } };
}

const challenge = (id: string): Action => ({
  type: 'startChallenge',
  character: HERO,
  person: 'person_1',
  challenge: id,
});

describe('the arena (Mechanics 5.17)', () => {
  it('starts an open challenge beside its keeper, as a practice fight on the same map', () => {
    const state = ring();
    expect(play(state, challenge('second'))).toBe(state);
    const fighting = play(state, challenge('first'));
    expect(fighting.fight?.practice).toBe('first');
    expect(fighting.fight?.exploring).toBe(false);
    expect(fighting.fight?.map).toBe('sand');
    expect(fighting.fight?.fighters.filter((each) => each.side === 'foes')).toHaveLength(1);
  });

  it('gives its prize and look only the first time, heals and goes back to exploring', () => {
    const won = hurtFoes(play(ring(), challenge('first')));
    expect(closingType(won)).toBe('endEncounter');
    const back = play(won, { type: 'endEncounter', pieces: [], rolls: [] });
    expect(back.fight?.exploring).toBe(true);
    expect(back.fight?.practice).toBeUndefined();
    expect(back.progress.arena).toEqual(['first']);
    expect(back.progress.beaten).toEqual([]);
    expect(back.spoils.map((piece) => piece.kind === 'gem' && piece.gem)).toEqual(['tough']);
    expect(back.characters[HERO]?.owned).toContain('laurel');
    const again = play(hurtFoes(play({ ...back, spoils: [] }, challenge('first'))), {
      type: 'endEncounter',
      pieces: [],
      rolls: [],
    });
    expect(again.spoils).toEqual([]);
    expect(again.progress.arena).toEqual(['first']);
    expect(play(back, challenge('second')).fight?.practice).toBe('second');
  });

  it('lets nobody die: a lost challenge heals the party and keeps it on the map', () => {
    const lost = hurtParty(play(ring(), challenge('first')));
    expect(closingType(lost)).toBe('endFight');
    const back = play(lost, { type: 'endFight', pieces: [], rolls: [] });
    expect(back.characters[HERO]?.wounds).toBe(0);
    expect(back.fight?.exploring).toBe(true);
    expect(back.fight?.map).toBe('sand');
    expect(back.progress.arena ?? []).toEqual([]);
  });
});
