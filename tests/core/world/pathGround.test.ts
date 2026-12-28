import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { groundOf, workedOutGround } from '../../../src/core/world/pathGround.ts';

const state = sampleCampaign();
const between = (from: string, to: string) =>
  Object.values(state.paths).find(
    (path) => state.places[path.from]?.name === from && state.places[path.to]?.name === to,
  );

describe('the ground of a path (Concept Mounts, answer 681 A)', () => {
  it('is worked out from the world: roads from towns, mountains where it climbs, fields elsewhere', () => {
    const toBridge = between('Estanyol', 'Pont Vell');
    const toVein = between('Cova de la Font Negra', 'La Vena Blava');
    const toCave = between('Pont Vell', 'Cova dels Ratpenats');
    if (!toBridge || !toVein || !toCave) {
      throw new Error('missing paths');
    }
    expect(workedOutGround(state, toBridge)).toBe('road');
    expect(workedOutGround(state, toVein)).toBe('mountain');
    expect(workedOutGround(state, toCave)).toBe('field');
  });

  it('can be set by the master and given back to the worked out one, and is saved', () => {
    const path = between('Pont Vell', 'Cova dels Ratpenats');
    if (!path) {
      throw new Error('missing path');
    }
    const save = (ground: 'mountain' | null) =>
      ({ type: 'savePath', id: path.id, minutes: path.minutes, discovered: true, ground }) as const;
    const set = reduce({ ...state, profile: 'master' }, save('mountain'));
    const setPath = set.paths[path.id];
    expect(setPath && groundOf(set, setPath)).toBe('mountain');
    expect(restoreState(serializeState(set))?.paths[path.id]?.ground).toBe('mountain');
    const back = reduce(set, save(null));
    expect(back.paths[path.id]?.ground).toBeUndefined();
  });
});
