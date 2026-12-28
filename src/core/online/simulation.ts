import { type Health, partyHealth } from '../character/health.ts';
import { fightResult, isDown, partyCharacters } from '../fight/fight.ts';
import type { GameState } from '../state/gameState.ts';

export const GEAR_CHOICES = ['weaker', 'expected', 'stronger', 'muchStronger'] as const;
export type GearChoice = (typeof GEAR_CHOICES)[number];

export const SIMULATION_PREFIX = 'simulation_';

export function isSimulation(campaign: string): boolean {
  return campaign.startsWith(SIMULATION_PREFIX);
}

export function isGearChoice(value: unknown): value is GearChoice {
  return typeof value === 'string' && (GEAR_CHOICES as readonly string[]).includes(value);
}

export interface SimulationResult {
  readonly at: string;
  readonly login: string;
  readonly scenario: string;
  readonly name: string;
  readonly choice: GearChoice;
  readonly gear: string;
  readonly won: boolean;
  readonly rounds: number;
  readonly healthLost: number;
  readonly fallen: number;
  readonly partySize: number;
}

export type SimulationOutcome = Pick<
  SimulationResult,
  'won' | 'rounds' | 'healthLost' | 'fallen' | 'partySize'
>;

export function simulationOutcome(state: GameState, start: Health): SimulationOutcome | null {
  const fight = state.fight;
  const result = fight && fightResult(state, fight);
  if (!fight || !result) {
    return null;
  }
  const party = fight.fighters.filter((fighter) => fighter.side === 'party');
  const now = partyHealth(state, partyCharacters(fight)).current;
  return {
    won: result === 'won',
    rounds: fight.round,
    healthLost: start.most === 0 ? 0 : Math.max(0, start.current - now) / start.most,
    fallen: party.filter((fighter) => isDown(state, fighter)).length,
    partySize: party.length,
  };
}
