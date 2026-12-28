import type { Character, GameState } from '../state/gameState.ts';
import { PLAY_MODES, type PlayMode } from '../state/playMode.ts';
import { withWorldOf } from './sharedWorld.ts';
import type { GearChoice, SimulationResult } from './simulation.ts';

export interface CampaignInfo {
  readonly id: string;
  readonly name: string;
}

interface CampaignMember {
  readonly name: string;
  readonly player: string | null;
}

interface CampaignPlayer {
  readonly login: string;
  readonly character: string | null;
}

export interface CampaignSummary extends CampaignInfo {
  readonly characters: readonly CampaignMember[];
  readonly players: readonly CampaignPlayer[];
}

export interface CampaignLobby {
  current(): CampaignSummary | null;
  all(): readonly CampaignSummary[];
  join(campaign: string): void;
  create(name: string, setup: CampaignSetup): void;
  rename(campaign: string, name: string): void;
  assign(login: string, campaign: string | null): void;
  restart(campaign: string): void;
  remove(campaign: string): void;
  copies(campaign: string): readonly string[] | null;
  askCopies(campaign: string): void;
  restoreCopy(campaign: string, copy: string): void;
  simulate(scenario: string, choice: GearChoice): void;
  leaveSimulation(): void;
  lastSimulation(): SimulationResult | null;
}

export const MAIN_CAMPAIGN = 'main';
export const MAIN_CAMPAIGN_NAME = 'La Vall';
export const LONGEST_CAMPAIGN_NAME = 40;
export const NEW_CHARACTER_NAME = 'Personatge';

export function campaignName(name: string): string | null {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= LONGEST_CAMPAIGN_NAME ? trimmed : null;
}

export function summaryOf(
  info: CampaignInfo,
  state: GameState,
  logins: readonly string[] = [],
): CampaignSummary {
  const characterOf = (login: string) =>
    Object.values(state.characters).find((character) => character.player === login)?.name ?? null;
  return {
    ...info,
    players: [...logins]
      .sort((a, b) => a.localeCompare(b, 'ca'))
      .map((login) => ({ login, character: characterOf(login) })),
    characters: Object.values(state.characters)
      .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
      .map((character) => ({ name: character.name, player: character.player ?? null })),
  };
}

export function freshCampaignId(taken: readonly string[]): string {
  let number = taken.length + 1;
  while (taken.includes(`campaign_${number}`)) {
    number += 1;
  }
  return `campaign_${number}`;
}

export function newCampaignState(world: GameState, fresh: GameState): GameState {
  return withWorldOf(fresh, world);
}

export const MOST_SOLO_CHARACTERS = 4;

export interface CampaignSetup {
  readonly mode: PlayMode;
  readonly characters: number;
}

export const TABLE_SETUP: CampaignSetup = { mode: 'role', characters: 1 };

export function isCampaignSetup(value: unknown): value is CampaignSetup {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { mode, characters } = value as Record<string, unknown>;
  return (
    PLAY_MODES.includes(mode as PlayMode) &&
    Number.isInteger(characters) &&
    (characters as number) >= 1 &&
    (characters as number) <= MOST_SOLO_CHARACTERS
  );
}

export function withSetup(state: GameState, setup: CampaignSetup): GameState {
  const wanted = setup.mode === 'videogame' ? setup.characters : 1;
  const blanks = Object.values(state.characters).filter(
    (character) => character.player === undefined && character.creating === true,
  );
  const [template] = blanks;
  if (!template) {
    return { ...state, playMode: setup.mode };
  }
  const taken = new Set(Object.keys(state.characters));
  const fresh: [string, Character][] = [];
  for (let number = blanks.length + 1; number <= wanted; number += 1) {
    let id = number;
    while (taken.has(`character_${id}`)) {
      id += 1;
    }
    const key = `character_${id}`;
    taken.add(key);
    fresh.push([key, { ...template, id: key, name: `${NEW_CHARACTER_NAME} ${number}` }]);
  }
  return {
    ...state,
    playMode: setup.mode,
    characters: { ...state.characters, ...Object.fromEntries(fresh) },
  };
}

export function campaignOfPlayer(
  campaigns: readonly CampaignInfo[],
  assigned: Readonly<Record<string, string>>,
  stateOf: (campaign: string) => GameState | undefined,
  login: string,
): string | null {
  const kept = assigned[login];
  if (kept && campaigns.some((campaign) => campaign.id === kept)) {
    return kept;
  }
  return (
    campaigns.find((campaign) =>
      Object.values(stateOf(campaign.id)?.characters ?? {}).some(
        (character) => character.player === login,
      ),
    )?.id ?? null
  );
}

export function loginsOf(state: GameState): string[] {
  return Object.values(state.characters).flatMap((character) =>
    character.player ? [character.player] : [],
  );
}

export function withPlayerCharacter(
  state: GameState,
  login: string,
  make: (id: string, name: string, login: string) => Character,
): GameState {
  if (loginsOf(state).includes(login)) {
    return state;
  }
  const name = login.charAt(0).toUpperCase() + login.slice(1);
  const free = Object.values(state.characters).find(
    (character) => character.player === undefined && character.creating === true,
  );
  if (free) {
    const linked = {
      ...free,
      player: login,
      name: free.name === NEW_CHARACTER_NAME ? name : free.name,
    };
    return { ...state, characters: { ...state.characters, [free.id]: linked } };
  }
  let number = Object.keys(state.characters).length + 1;
  while (`character_${number}` in state.characters) {
    number += 1;
  }
  const id = `character_${number}`;
  return { ...state, characters: { ...state.characters, [id]: make(id, name, login) } };
}

export function withoutPlayer(state: GameState, login: string): GameState {
  const linked = Object.values(state.characters).filter((character) => character.player === login);
  if (linked.length === 0) {
    return state;
  }
  const freed = linked.map((character) => {
    const { player: _, ...rest } = character;
    return [character.id, rest] as const;
  });
  return { ...state, characters: { ...state.characters, ...Object.fromEntries(freed) } };
}
