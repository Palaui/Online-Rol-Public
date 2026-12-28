import { scenarioName, scenarioOf, scenarioStart } from '../src/content/fightScenarios.ts';
import { gearFor } from '../src/content/referenceParty.ts';
import { sampleCampaign } from '../src/content/sampleCampaign.ts';
import { type Health, partyHealth } from '../src/core/character/health.ts';
import { partyCharacters } from '../src/core/fight/fight.ts';
import { newCampaignState } from '../src/core/online/lobby.ts';
import type { GearChoice } from '../src/core/online/simulation.ts';
import type { GameState } from '../src/core/state/gameState.ts';

export interface SimulationStart {
  readonly state: GameState;
  readonly name: string;
  readonly gear: string;
  readonly start: Health;
}

export function simulationStart(
  world: GameState,
  scenarioId: string,
  choice: GearChoice,
): SimulationStart | null {
  const scenario = scenarioOf(scenarioId);
  if (!scenario) {
    return null;
  }
  const base = newCampaignState(world, sampleCampaign());
  const gear = gearFor(scenario.gear, choice);
  const state = scenarioStart(base, scenario, gear);
  if (!state?.fight) {
    return null;
  }
  return {
    state,
    name: scenarioName(base, scenario),
    gear,
    start: partyHealth(state, partyCharacters(state.fight)),
  };
}
