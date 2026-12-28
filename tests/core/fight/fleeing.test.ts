import { describe, expect, it } from 'vitest';
import { FLEE_TURNS, mindOf } from '../../../src/core/fight/behaviours.ts';
import { type Fight, fighterHealth } from '../../../src/core/fight/fight.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function goatFight(fleeing: boolean): { state: GameState; fight: Fight; goat: string } {
  const campaign = startedCampaign();
  const goats = campaign.monsterFamilies.family_monster_goats;
  if (!goats) {
    throw new Error('no goats');
  }
  const base = {
    ...campaign,
    profile: 'master' as const,
    monsterFamilies: fleeing
      ? {
          ...campaign.monsterFamilies,
          family_monster_goats: { ...goats, behaviours: ['fleeHurt' as const] },
        }
      : campaign.monsterFamilies,
  };
  const started = reduce(base, {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: Object.keys(base.characters),
    monsters: [],
  });
  const goat = started.fight?.fighters.find((each) => each.side === 'foes');
  if (!started.fight || !goat) {
    throw new Error('no goat');
  }
  const faces = Object.fromEntries(
    started.fight.fighters.map((each) => [each.id, each.id === goat.id ? 20 : 1]),
  );
  const rolled = reduce(started, { type: 'rollInitiative', faces, at: 1, reason: '' });
  const fight = rolled.fight;
  if (!fight) {
    throw new Error('no fight');
  }
  const most = fighterHealth(rolled, goat).most;
  const hurt = {
    ...fight,
    fighters: fight.fighters.map((each) =>
      each.id === goat.id ? { ...each, wounds: most - 1 } : each,
    ),
  };
  return { state: { ...rolled, fight: hurt }, fight: hurt, goat: goat.id };
}

describe('a hurt foe that flees (Marc, 2026-11-03)', () => {
  it('runs for two of its turns, then turns back and fights', () => {
    const { state, fight, goat } = goatFight(true);
    const runner = fight.fighters.find((each) => each.id === goat);
    if (!runner) {
      throw new Error('no goat');
    }
    expect(fight.order[fight.turn]).toBe(goat);
    expect(mindOf(state, runner).fleeing).toBe(true);
    const ended = reduce(state, { type: 'endTurn', spots: {} });
    expect(ended.fight?.fighters.find((each) => each.id === goat)?.fled).toBe(1);
    expect(mindOf(state, { ...runner, fled: FLEE_TURNS - 1 }).fleeing).toBe(true);
    expect(mindOf(state, { ...runner, fled: FLEE_TURNS }).fleeing).toBe(false);
  });

  it('never makes the goats run: they always try to charge (answer 872)', () => {
    const { state, fight, goat } = goatFight(false);
    const hurt = fight.fighters.find((each) => each.id === goat);
    if (!hurt) {
      throw new Error('no goat');
    }
    expect(mindOf(state, hurt).fleeing).toBe(false);
  });
});
