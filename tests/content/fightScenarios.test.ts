import { describe, expect, it } from 'vitest';
import {
  FIGHT_SCENARIOS,
  inArea,
  scenarioFoes,
  scenarioName,
  scenarioStart,
  scenariosOn,
} from '../../src/content/fightScenarios.ts';
import { GEAR_LEVELS, gearFor } from '../../src/content/referenceParty.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { WAITING_FOR_INITIATIVE } from '../../src/core/fight/fight.ts';

describe('the fight scenarios of the master’s simulator (Season 25, answer 812 B)', () => {
  const world = sampleCampaign();

  it('give every foe of every map to exactly one fight', () => {
    for (const map of Object.values(world.maps)) {
      const fights = scenariosOn(map.id);
      for (const foe of map.foes) {
        const owners = fights.filter((fight) => !fight.area || inArea(fight.area, foe.tile));
        expect(owners.length, `${map.id} ${foe.template} at ${foe.tile.x},${foe.tile.y}`).toBe(1);
      }
    }
  });

  it('give every arena challenge one fight', () => {
    const challenges = Object.values(world.maps).flatMap((map) =>
      map.people.flatMap((person) => person.challenges ?? []),
    );
    for (const challenge of challenges) {
      expect(
        FIGHT_SCENARIOS.filter((fight) => fight.challenge === challenge.id),
        challenge.id,
      ).toHaveLength(1);
    }
  });

  it('only name maps that exist, and fights that hold foes', () => {
    for (const scenario of FIGHT_SCENARIOS) {
      const map = world.maps[scenario.map];
      expect(map, scenario.id).toBeDefined();
      const { area } = scenario;
      if (area && map) {
        expect(
          map.foes.some((foe) => inArea(area, foe.tile)),
          scenario.id,
        ).toBe(true);
      }
    }
  });

  it('start each fight with the whole party, waiting for the initiative', () => {
    for (const scenario of FIGHT_SCENARIOS) {
      const started = scenarioStart(world, scenario, scenario.gear);
      const fight = started?.fight;
      expect(fight, scenario.id).toBeTruthy();
      expect(fight?.exploring, scenario.id).toBeFalsy();
      expect(fight?.turn, scenario.id).toBe(WAITING_FOR_INITIATIVE);
      expect(
        fight?.fighters.filter((each) => each.side === 'party'),
        scenario.id,
      ).toHaveLength(4);
      expect(
        fight?.fighters.some((each) => each.side === 'foes'),
        scenario.id,
      ).toBe(true);
      expect(scenarioName(world, scenario).length, scenario.id).toBeGreaterThan(0);
    }
  });

  it('builds every gear level, weaker to much stronger around the expected one', () => {
    const [scenario] = FIGHT_SCENARIOS;
    for (const gear of GEAR_LEVELS) {
      expect(scenario && scenarioStart(world, scenario, gear)?.fight, gear).toBeTruthy();
    }
    expect(gearFor('seasoned', 'weaker')).toBe('start');
    expect(gearFor('seasoned', 'expected')).toBe('seasoned');
    expect(gearFor('seasoned', 'stronger')).toBe('veteran');
    expect(gearFor('seasoned', 'muchStronger')).toBe('blue');
    expect(gearFor('start', 'weaker')).toBe('worn');
    expect(gearFor('blue', 'muchStronger')).toBe('purple');
  });
});

describe('the simulator’s list tells which foes each fight has', () => {
  it('counts the foes of a fight by kind', () => {
    const world = sampleCampaign();
    const goats = FIGHT_SCENARIOS.find((fight) => fight.id === 'fight_goat_meadow');
    if (!goats) {
      throw new Error('no goats');
    }
    const foes = world.maps.map_goat_meadow?.foes ?? [];
    const name = world.monsters[foes[0]?.template ?? '']?.name ?? '';
    expect(scenarioFoes(world, goats)).toContain(`× ${name}`);
  });
});
