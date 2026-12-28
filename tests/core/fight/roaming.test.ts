import { describe, expect, it } from 'vitest';
import { WAITING_FOR_INITIATIVE } from '../../../src/core/fight/fight.ts';
import { mapFromText, mapToText, readMapText } from '../../../src/core/map/mapText.ts';
import { foundBy } from '../../../src/core/map/secrets.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { fightsOn, roams } from '../../../src/core/state/roam.ts';
import { HERO } from '../state/testCampaign.ts';
import { arena } from './arena.ts';

const MATE = 'mate';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const hall = (id: string, roam: boolean) =>
  mapFromText(id, {
    name: id,
    roam,
    rows: Array.from({ length: 12 }, () => '....................'),
  });

function town(): GameState {
  const base = arena();
  const hero = base.characters[HERO];
  if (!hero) {
    throw new Error('missing hero');
  }
  return play(
    {
      ...base,
      characters: { ...base.characters, [MATE]: { ...hero, id: MATE, name: 'Mate' } },
      maps: { ...base.maps, square: hall('square', true), cellar: hall('cellar', true) },
    },
    {
      type: 'placeSecret',
      map: 'square',
      tile: { x: 15, y: 0 },
      kind: 'chest',
      difficulty: 10,
      damage: 0,
      size: 0,
    },
    { type: 'placeExit', map: 'square', tile: { x: 19, y: 11 } },
    { type: 'linkExit', map: 'square', exit: 'exit_1', to: 'cellar' },
  );
}

const roaming = (state: GameState) =>
  play(state, {
    type: 'startFight',
    map: 'square',
    characters: [HERO, MATE],
    monsters: [],
    exploring: true,
  });

describe('maps only for exploring (Mechanics 5.16)', () => {
  it('are marked by the master and written in the JSON', () => {
    const state = town();
    expect(state.maps.square?.roam).toBe(true);
    const off = play(state, { type: 'roamMap', map: 'square', roam: false });
    expect(off.maps.square?.roam).toBeUndefined();
    expect(
      play({ ...state, profile: 'player' }, { type: 'roamMap', map: 'square', roam: false }).maps
        .square?.roam,
    ).toBe(true);
    const written = readMapText(mapToText(state.maps.square ?? hall('square', true)));
    expect(typeof written !== 'string' && written.roam).toBe(true);
  });

  it('let each character walk anywhere on their own, with no initiative or turns', () => {
    const state = roaming(town());
    expect(state.fight && roams(state, state.fight)).toBe(true);
    expect(state.fight?.turn).toBe(WAITING_FOR_INITIATIVE);
    const walked = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 18, y: 6 },
      free: false,
    });
    const [hero, mate] = walked.fight?.fighters ?? [];
    expect(hero?.tile).toEqual({ x: 18, y: 6 });
    expect(mate?.tile).toEqual(state.fight?.fighters[1]?.tile);
    const back = play(walked, {
      type: 'moveFighter',
      fighter: 'fighter_2',
      to: { x: 2, y: 2 },
      free: false,
    });
    expect(back.fight?.fighters[1]?.tile).toEqual({ x: 2, y: 2 });
  });

  it('let each player move only their own character, and nobody attacks', () => {
    const state = { ...roaming(town()), profile: 'player' as const };
    const mine = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 10, y: 5 },
      free: false,
    });
    expect(mine.fight?.fighters[0]?.tile).toEqual({ x: 10, y: 5 });
    expect(
      play(state, { type: 'moveFighter', fighter: 'fighter_2', to: { x: 10, y: 5 }, free: false }),
    ).toBe(state);
  });

  it('find secrets with a fixed 10 plus Perception, wherever the party stands', () => {
    const state = roaming(town());
    const far = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 12, y: 0 },
      free: false,
    });
    expect(far.maps.square && foundBy(far.maps.square, 'secret_1', HERO)).toBe(false);
    const near = play(far, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 13, y: 0 },
      free: false,
    });
    expect(near.maps.square && foundBy(near.maps.square, 'secret_1', HERO)).toBe(true);
  });

  it('open chests and take exits without spending a turn', () => {
    const state = roaming(town());
    const near = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 14, y: 0 },
      free: false,
    });
    const opened = play(near, { type: 'useSecret', fighter: 'fighter_1', tile: { x: 15, y: 0 } });
    expect(opened.maps.square?.sprung).toContain('secret_1');
    expect(opened.fight?.fighters[0]?.acted).toBe(false);
    const down = play(
      opened,
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 18, y: 11 }, free: false },
      { type: 'takeExit', fighter: 'fighter_2', tile: { x: 19, y: 11 } },
    );
    expect(down.fight?.map).toBe('cellar');
    expect(down.fight && roams(down, down.fight)).toBe(true);
  });

  it('turn into an ordinary fight when the master begins one', () => {
    const state = play(roaming(town()), { type: 'beginCombat' });
    expect(state.fight && roams(state, state.fight)).toBe(false);
    expect(
      play(state, { type: 'moveFighter', fighter: 'fighter_1', to: { x: 18, y: 6 }, free: false })
        .fight?.fighters[0]?.tile,
    ).not.toEqual({ x: 18, y: 6 });
  });
});

describe('walking into a mate while exploring', () => {
  it('swaps places, so nobody gets boxed in by the party', () => {
    const state = play(
      roaming(town()),
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 5, y: 5 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 6, y: 5 }, free: true },
    );
    const swapped = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 6, y: 5 },
      free: false,
    });
    expect(swapped.fight?.fighters[0]?.tile).toEqual({ x: 6, y: 5 });
    expect(swapped.fight?.fighters[1]?.tile).toEqual({ x: 5, y: 5 });
  });

  it('never moves another player’s character', () => {
    const state = play(
      roaming(town()),
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 5, y: 5 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 6, y: 5 }, free: true },
    );
    const player = { ...state, profile: 'player' as const, selected: HERO };
    const tried = play(player, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 6, y: 5 },
      free: false,
    });
    expect(tried.fight?.fighters[1]?.tile).toEqual({ x: 6, y: 5 });
  });
});

describe('maps where no fight will happen (Marc: «no les farem servir»)', () => {
  it('offer no combat when only for exploring or already won', () => {
    const state = town();
    expect(fightsOn(state, 'square')).toBe(false);
    expect(fightsOn(state, 'cellar')).toBe(false);
    const field = {
      ...state,
      maps: { ...state.maps, cellar: { ...(state.maps.cellar ?? fail()), roam: false } },
    };
    expect(fightsOn(field, 'cellar')).toBe(true);
    const won = { ...field, progress: { ...field.progress, wonMaps: ['cellar'] } };
    expect(fightsOn(won, 'cellar')).toBe(false);
  });
});

function fail(): never {
  throw new Error('missing map');
}
