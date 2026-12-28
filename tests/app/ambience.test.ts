import { describe, expect, it } from 'vitest';
import { ambienceFor } from '../../src/app/ambience.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';

const NIL = 'character_nil';
const LLUC = 'character_lluc';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function standing(map: string, nil: { x: number; y: number }, hour = 12): GameState {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const timed = { ...base, journey: { ...base.journey, time: hour * 60 } };
  return play(
    timed,
    { type: 'startFight', map, characters: [NIL, LLUC], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: nil, free: true },
  );
}

describe('the sounds of where each character stands (answer 615 A)', () => {
  it('hears the tavern’s murmur next to Quim, and less of it across the market', () => {
    const inn = ambienceFor(standing('map_riudarenes_market', { x: 24, y: 27 }), NIL);
    const far = ambienceFor(standing('map_riudarenes_market', { x: 5, y: 5 }), NIL);
    expect(inn.murmur).toBeGreaterThan(0.6);
    expect(far.murmur).toBeLessThan(inn.murmur);
    expect(inn.drips).toBe(0);
  });

  it('hears drips in a cave and no birds; birds outdoors by day but not at night', () => {
    const cave = standing('map_bat_cave', { x: 5, y: 5 });
    expect(ambienceFor(cave, NIL).drips).toBeGreaterThan(0);
    expect(ambienceFor(cave, NIL).birds).toBe(0);
    expect(ambienceFor(standing('map_goat_meadow', { x: 5, y: 5 }), NIL).birds).toBeGreaterThan(0);
    expect(ambienceFor(standing('map_goat_meadow', { x: 5, y: 5 }, 23), NIL).birds).toBe(0);
  });

  it('follows each player’s own character: one who is not on the map hears the place', () => {
    const state = standing('map_bat_cave', { x: 5, y: 5 });
    expect(ambienceFor(state, 'character_berta').drips).toBe(0);
  });
});
