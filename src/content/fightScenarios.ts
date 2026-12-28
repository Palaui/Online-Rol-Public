import { arrivalOf, withPartyAt } from '../core/fight/difficulty.ts';
import type { Tile } from '../core/map/battleMap.ts';
import type { MonsterGroup } from '../core/state/fightOpening.ts';
import type { GameState } from '../core/state/gameState.ts';
import { reduce } from '../core/state/reduce.ts';
import file from './fightScenarios.json' with { type: 'json' };
import { GEAR_LEVELS, type GearLevel, partyWithGear } from './referenceParty.ts';

export interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface FightScenario {
  readonly id: string;
  readonly map: string;
  readonly gear: GearLevel;
  readonly name?: string;
  readonly area?: Area;
  readonly partyAt?: Tile;
  readonly challenge?: string;
}

function isGear(value: string): value is GearLevel {
  return (GEAR_LEVELS as readonly string[]).includes(value);
}

export const FIGHT_SCENARIOS: readonly FightScenario[] = Object.entries(file.scenarios).flatMap(
  ([id, scenario]) => (isGear(scenario.gear) ? [{ ...scenario, id, gear: scenario.gear }] : []),
);

export function scenarioOf(id: string): FightScenario | undefined {
  return FIGHT_SCENARIOS.find((scenario) => scenario.id === id);
}

export function scenariosOn(map: string): readonly FightScenario[] {
  return FIGHT_SCENARIOS.filter((scenario) => scenario.map === map);
}

export function inArea(area: Area, tile: Tile): boolean {
  return (
    tile.x >= area.x &&
    tile.x < area.x + area.width &&
    tile.y >= area.y &&
    tile.y < area.y + area.height
  );
}

export function challengeOf(
  state: GameState,
  scenario: FightScenario,
): { readonly name: string; readonly monsters: readonly MonsterGroup[] } | undefined {
  return state.maps[scenario.map]?.people
    .flatMap((person) => person.challenges ?? [])
    .find((challenge) => challenge.id === scenario.challenge);
}

export function scenarioName(state: GameState, scenario: FightScenario): string {
  const map = state.maps[scenario.map]?.name ?? scenario.map;
  const own = scenario.challenge ? challengeOf(state, scenario)?.name : scenario.name;
  return own ? `${map} · ${own}` : map;
}

export function scenarioFoes(state: GameState, scenario: FightScenario): string {
  const map = state.maps[scenario.map];
  const { area } = scenario;
  const groups: readonly MonsterGroup[] = scenario.challenge
    ? (challengeOf(state, scenario)?.monsters ?? [])
    : Object.entries(
        (map?.foes ?? [])
          .filter((foe) => !area || inArea(area, foe.tile))
          .reduce<Record<string, number>>((counts, foe) => {
            counts[foe.template] = (counts[foe.template] ?? 0) + 1;
            return counts;
          }, {}),
      ).map(([template, count]) => ({ template, count }));
  return groups
    .map((group) => `${group.count} × ${state.monsters[group.template]?.name ?? group.template}`)
    .join(' · ');
}

export interface ScenarioSetup {
  readonly state: GameState;
  readonly map: string;
  readonly monsters: readonly MonsterGroup[];
  readonly partyAt?: Tile;
}

export function scenarioSetup(
  base: GameState,
  scenario: FightScenario,
  gear: GearLevel,
): ScenarioSetup | null {
  const party = partyWithGear(base, gear);
  const map = party.maps[scenario.map];
  const monsters = scenario.challenge ? challengeOf(party, scenario)?.monsters : [];
  if (!map || !monsters) {
    return null;
  }
  const { area } = scenario;
  const foes = area ? map.foes.filter((foe) => inArea(area, foe.tile)) : map.foes;
  return {
    state: {
      ...party,
      profile: 'master',
      playMode: 'role',
      fight: null,
      rolls: [],
      maps: { ...party.maps, [map.id]: { ...map, foes } },
    },
    map: map.id,
    monsters,
    ...(scenario.partyAt ? { partyAt: scenario.partyAt } : {}),
  };
}

export function scenarioStart(
  base: GameState,
  scenario: FightScenario,
  gear: GearLevel,
): GameState | null {
  const setup = scenarioSetup(base, scenario, gear);
  if (!setup) {
    return null;
  }
  const started = reduce(setup.state, {
    type: 'startFight',
    map: setup.map,
    characters: Object.keys(setup.state.characters),
    monsters: setup.monsters,
  });
  if (!started.fight) {
    return null;
  }
  const arrival = setup.partyAt ?? arrivalOf(started, setup.map);
  return arrival ? withPartyAt(started, arrival) : started;
}
