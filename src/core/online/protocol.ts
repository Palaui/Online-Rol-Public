import type { Action } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import type { Change } from './changes.ts';
import {
  type CampaignInfo,
  type CampaignSetup,
  type CampaignSummary,
  isCampaignSetup,
} from './lobby.ts';
import type { Seat } from './seats.ts';
import { type GearChoice, isGearChoice, type SimulationResult } from './simulation.ts';
import type { Refusal } from './table.ts';

export const CAMPAIGN_PATH = '/ws';
export const NO_LOGIN_CLOSE = 4401;

export type ClientMessage =
  | { readonly type: 'act'; readonly action: Action }
  | { readonly type: 'join'; readonly campaign: string }
  | { readonly type: 'createCampaign'; readonly name: string; readonly setup?: CampaignSetup }
  | { readonly type: 'renameCampaign'; readonly campaign: string; readonly name: string }
  | { readonly type: 'assignPlayer'; readonly login: string; readonly campaign: string | null }
  | { readonly type: 'restartCampaign'; readonly campaign: string }
  | { readonly type: 'deleteCampaign'; readonly campaign: string }
  | { readonly type: 'exportWorld' }
  | { readonly type: 'askRelief' }
  | { readonly type: 'report'; readonly text: string; readonly version: string }
  | { readonly type: 'exportReports'; readonly since?: string }
  | { readonly type: 'listCopies'; readonly campaign: string }
  | { readonly type: 'restoreCopy'; readonly campaign: string; readonly copy: string }
  | { readonly type: 'simulate'; readonly scenario: string; readonly choice: GearChoice }
  | { readonly type: 'leaveSimulation' }
  | { readonly type: 'exportSimulations'; readonly since?: string };

export const LONGEST_REPORT = 2000;

export interface ProblemReport {
  readonly name: string;
  readonly at: string;
  readonly login: string;
  readonly campaign: string;
  readonly version: string;
  readonly text: string;
  readonly state: unknown;
}

export interface ReliefImages {
  readonly digest: string;
  readonly width: number;
  readonly height: number;
  readonly under: string;
  readonly surface: string;
  readonly top: string;
  readonly shores: readonly (readonly number[])[];
}

export type ServerMessage =
  | {
      readonly type: 'welcome';
      readonly seat: Seat;
      readonly state: GameState;
      readonly campaign?: CampaignInfo;
      readonly campaigns?: readonly CampaignSummary[];
    }
  | {
      readonly type: 'changes';
      readonly changes: readonly Change[];
      readonly hand?: Piece | null;
    }
  | { readonly type: 'campaigns'; readonly campaigns: readonly CampaignSummary[] }
  | { readonly type: 'world'; readonly world: unknown }
  | ({ readonly type: 'relief' } & ReliefImages)
  | { readonly type: 'reported' }
  | { readonly type: 'copies'; readonly campaign: string; readonly copies: readonly string[] }
  | { readonly type: 'reports'; readonly reports: readonly ProblemReport[] }
  | { readonly type: 'simulated'; readonly result: SimulationResult }
  | { readonly type: 'simulations'; readonly results: readonly SimulationResult[] }
  | { readonly type: 'refused'; readonly reason: Refusal };

const isText = (value: unknown): value is string => typeof value === 'string';

export function parseClientMessage(written: string): ClientMessage | null {
  let message: unknown;
  try {
    message = JSON.parse(written);
  } catch {
    return null;
  }
  if (typeof message !== 'object' || message === null) {
    return null;
  }
  const {
    type,
    action,
    campaign,
    name,
    login,
    text,
    version,
    since,
    copy,
    scenario,
    choice,
    setup,
  } = message as Record<string, unknown>;
  switch (type) {
    case 'act': {
      const isAction =
        typeof action === 'object' &&
        action !== null &&
        typeof (action as { type?: unknown }).type === 'string';
      return isAction ? { type, action: action as Action } : null;
    }
    case 'join':
      return isText(campaign) ? { type, campaign } : null;
    case 'createCampaign':
      return isText(name) ? { type, name, ...(isCampaignSetup(setup) ? { setup } : {}) } : null;
    case 'renameCampaign':
      return isText(campaign) && isText(name) ? { type, campaign, name } : null;
    case 'assignPlayer':
      return isText(login) && (campaign === null || isText(campaign))
        ? { type, login, campaign }
        : null;
    case 'restartCampaign':
    case 'deleteCampaign':
      return isText(campaign) ? { type, campaign } : null;
    case 'exportWorld':
    case 'askRelief':
      return { type };
    case 'report': {
      const words = isText(text) ? text.trim() : '';
      return words.length > 0 && words.length <= LONGEST_REPORT && isText(version)
        ? { type, text: words, version }
        : null;
    }
    case 'listCopies':
      return isText(campaign) ? { type, campaign } : null;
    case 'restoreCopy':
      return isText(campaign) && isText(copy) ? { type, campaign, copy } : null;
    case 'exportReports':
    case 'exportSimulations':
      return isText(since) ? { type, since } : { type };
    case 'simulate':
      return isText(scenario) && isGearChoice(choice) ? { type, scenario, choice } : null;
    case 'leaveSimulation':
      return { type };
    default:
      return null;
  }
}
