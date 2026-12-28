import type { Action } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import { profileFor } from '../state/playMode.ts';
import { reduce } from '../state/reduce.ts';
import type { Listener, Store } from '../state/store.ts';
import { changesBetween, withChanges } from './changes.ts';
import type { CampaignInfo, CampaignLobby, CampaignSummary } from './lobby.ts';
import { summaryOf } from './lobby.ts';
import {
  followingFight,
  type Personal,
  personalOf,
  seated,
  seatView,
  withPersonal,
} from './personal.ts';
import type { ClientMessage, ReliefImages, ServerMessage } from './protocol.ts';
import type { Seat } from './seats.ts';
import type { SimulationResult } from './simulation.ts';
import type { Refusal } from './table.ts';

export interface OnlineStore extends Store {
  readonly seat: Seat;
  readonly lobby: CampaignLobby;
  receive(message: ServerMessage): void;
}

const NEVER_LOCAL: readonly Action['type'][] = ['startNewGame'];
export const RELIEF_WAIT_MILLISECONDS = 45_000;
export const REPORT_WAIT_MILLISECONDS = 15_000;

interface Waiting<T = ReliefImages> {
  readonly resolve: (value: T) => void;
  readonly reject: (reason: Error) => void;
}

function staysLocal(before: GameState, after: GameState): boolean {
  return after.hand === before.hand && changesBetween(before, after).length === 0;
}

function keptAcross(before: GameState, after: GameState): Personal {
  const kept = personalOf(before);
  return {
    ...kept,
    hand: after.hand,
    selected: kept.selected in after.characters ? kept.selected : after.selected,
  };
}

export function createOnlineStore(
  seat: Seat,
  first: GameState,
  send: (action: Action) => void,
  onRefused: (reason: Refusal) => void = () => {},
  tell: (message: ClientMessage) => void = () => {},
  version = '',
): OnlineStore {
  const listeners = new Set<Listener>();
  let reliefWaiting: Waiting[] = [];
  let reliefTimer: ReturnType<typeof setTimeout> | null = null;
  const settleRelief = (settle: (wait: Waiting) => void) => {
    const waiting = reliefWaiting;
    reliefWaiting = [];
    if (reliefTimer !== null) {
      clearTimeout(reliefTimer);
      reliefTimer = null;
    }
    for (const wait of waiting) {
      settle(wait);
    }
  };
  let reportWaiting: Waiting<void>[] = [];
  const settleReports = (settle: (wait: Waiting<void>) => void) => {
    const waiting = reportWaiting;
    reportWaiting = [];
    for (const wait of waiting) {
      settle(wait);
    }
  };
  let campaign: CampaignInfo | null = null;
  let campaigns: readonly CampaignSummary[] = [];
  let lastSimulation: SimulationResult | null = null;
  const copies = new Map<string, readonly string[]>();
  const placed = (state: GameState) => {
    const personal = seated(state, seat, personalOf(state));
    return seatView(state, seat, {
      ...personal,
      profile: seat.role === 'master' ? state.profile : 'player',
    });
  };
  let state = seatView(first, seat, seated(first, seat, personalOf(first)));
  const tellListeners = () => {
    for (const listener of listeners) {
      listener(state);
    }
  };
  const show = (next: GameState) => {
    if (next === state) {
      return;
    }
    state = next;
    tellListeners();
  };
  const lobby: CampaignLobby = {
    current: () =>
      campaign &&
      (campaigns.find((each) => each.id === campaign?.id) ?? summaryOf(campaign, state)),
    all: () => campaigns,
    join: (id) => tell({ type: 'join', campaign: id }),
    create: (name, setup) => tell({ type: 'createCampaign', name, setup }),
    rename: (id, name) => tell({ type: 'renameCampaign', campaign: id, name }),
    assign: (login, id) => tell({ type: 'assignPlayer', login, campaign: id }),
    restart: (id) => tell({ type: 'restartCampaign', campaign: id }),
    remove: (id) => tell({ type: 'deleteCampaign', campaign: id }),
    copies: (id) => copies.get(id) ?? null,
    askCopies: (id) => tell({ type: 'listCopies', campaign: id }),
    restoreCopy: (id, copy) => {
      copies.delete(id);
      tell({ type: 'restoreCopy', campaign: id, copy });
    },
    simulate: (scenario, choice) => tell({ type: 'simulate', scenario, choice }),
    leaveSimulation: () => tell({ type: 'leaveSimulation' }),
    lastSimulation: () => lastSimulation,
  };
  return {
    seat,
    lobby,
    getState: () => state,
    dispatch(action) {
      if (NEVER_LOCAL.includes(action.type)) {
        return;
      }
      if (action.type === 'setProfile') {
        if (seat.role === 'master' && action.profile !== state.profile) {
          show(placed({ ...state, profile: action.profile }));
        }
        return;
      }
      if (action.type === 'setPlayMode') {
        if (seat.role === 'master' && action.mode !== state.playMode) {
          send(action);
          show(placed({ ...state, profile: profileFor(action.mode) }));
        }
        return;
      }
      const next = reduce(state, action);
      if (next === state) {
        return;
      }
      if (staysLocal(state, next)) {
        const shown = placed(next);
        show(shown);
        if (
          seat.role === 'player' &&
          action.type === 'selectCharacter' &&
          shown.selected === action.id
        ) {
          send(action);
        }
        return;
      }
      send(action);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    askRelief() {
      return new Promise<ReliefImages>((resolve, reject) => {
        reliefWaiting.push({ resolve, reject });
        if (reliefWaiting.length === 1) {
          tell({ type: 'askRelief' });
          reliefTimer = setTimeout(
            () => settleRelief((wait) => wait.reject(new Error('The world relief did not come'))),
            RELIEF_WAIT_MILLISECONDS,
          );
        }
      });
    },
    report(words) {
      return new Promise<void>((resolve, reject) => {
        const wait = { resolve, reject };
        reportWaiting.push(wait);
        tell({ type: 'report', text: words, version });
        setTimeout(() => {
          if (reportWaiting.includes(wait)) {
            reportWaiting = reportWaiting.filter((each) => each !== wait);
            reject(new Error('The report was not received'));
          }
        }, REPORT_WAIT_MILLISECONDS);
      });
    },
    receive(message) {
      switch (message.type) {
        case 'welcome':
          campaign = message.campaign ?? campaign;
          campaigns = message.campaigns ?? campaigns;
          show(placed(withPersonal(message.state, keptAcross(state, message.state))));
          if (reliefWaiting.length > 0) {
            tell({ type: 'askRelief' });
          }
          return;
        case 'changes': {
          const changed = followingFight(state, withChanges(state, message.changes));
          const handed = message.hand === undefined ? changed : { ...changed, hand: message.hand };
          show(placed(handed));
          return;
        }
        case 'world':
        case 'reports':
        case 'simulations':
          return;
        case 'simulated':
          lastSimulation = message.result;
          tellListeners();
          return;
        case 'copies':
          copies.set(message.campaign, message.copies);
          tellListeners();
          return;
        case 'reported':
          settleReports((wait) => wait.resolve());
          return;
        case 'relief': {
          const { type: _, ...images } = message;
          settleRelief((wait) => wait.resolve(images));
          return;
        }
        case 'campaigns':
          campaigns = message.campaigns;
          tellListeners();
          return;
        case 'refused':
          onRefused(message.reason);
          return;
      }
    },
  };
}
