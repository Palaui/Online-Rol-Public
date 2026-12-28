import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { text } from '../src/content/text/texts.ts';
import { isLogin } from '../src/core/character/player.ts';
import { type Change, changesBetween, withChanges } from '../src/core/online/changes.ts';
import {
  type CampaignSummary,
  campaignName,
  campaignOfPlayer,
  freshCampaignId,
  loginsOf,
  MAIN_CAMPAIGN,
  newCampaignState,
  summaryOf,
  TABLE_SETUP,
  withoutPlayer,
  withPlayerCharacter,
  withSetup,
} from '../src/core/online/lobby.ts';
import {
  type MachineWords,
  machineActions,
  machineSteps,
  walkMilliseconds,
} from '../src/core/online/machine.ts';
import { changesFor } from '../src/core/online/personal.ts';
import {
  CAMPAIGN_PATH,
  type ClientMessage,
  NO_LOGIN_CLOSE,
  parseClientMessage,
  type ServerMessage,
} from '../src/core/online/protocol.ts';
import { MASTER_LOGIN, type Seat, seatOf } from '../src/core/online/seats.ts';
import { withWorldOf, worldChangesFor } from '../src/core/online/sharedWorld.ts';
import {
  type GearChoice,
  isSimulation,
  SIMULATION_PREFIX,
  type SimulationResult,
  simulationOutcome,
} from '../src/core/online/simulation.ts';
import { type Outcome, playAt, returnHand, type Table, viewOf } from '../src/core/online/table.ts';
import {
  type WorldContent,
  worldDigest,
  worldOf,
  writtenWorld,
} from '../src/core/online/worldFile.ts';
import { serializeState } from '../src/core/save/save.ts';
import type { Character, GameState } from '../src/core/state/gameState.ts';
import type { CampaignShelf } from './campaignShelf.ts';
import { createMachineRunner } from './machineRunner.ts';
import { reliefMaker } from './reliefMaker.ts';
import { type SimulationStart, simulationStart } from './simulationStart.ts';

const HEARTBEAT_MILLISECONDS = 30_000;
const LARGEST_MESSAGE_BYTES = 4 * 1024 * 1024;
const MACHINE_PAUSE_MILLISECONDS = 700;
const MACHINE_MOVE_PAUSE_MILLISECONDS = 600;
const MACHINE_SEAT: Seat = { login: '#machine', role: 'master' };

const MACHINE_WORDS: MachineWords = {
  initiative: text('initiative_reason'),
  loot: text('fight_loot_reason'),
  bareHands: text('fight_bare_hands'),
  attack: (attack, targets) => text('fight_attack_reason', { attack, targets }),
};

interface CampaignServerOptions {
  readonly shelf: CampaignShelf;
  readonly fresh: () => GameState;
  readonly character: (id: string, name: string, login: string) => Character;
  readonly upToDate?: (state: GameState) => GameState;
  readonly loginOf: (request: IncomingMessage) => string | null;
  readonly masterLogin?: string;
  readonly refuseOtherPaths?: boolean;
  readonly world?: { readonly content: WorldContent; readonly base: string };
  readonly warn?: (message: string) => void;
  readonly random?: () => number;
  readonly reliefAtStart?: boolean;
}

export interface CampaignServer {
  close(): void;
}

interface Simulation extends Omit<SimulationStart, 'state'> {
  readonly login: string;
  readonly from: string;
  readonly scenario: string;
  readonly choice: GearChoice;
}

interface Sitting {
  readonly seat: Seat;
  campaign: string;
}

type Act = Extract<ClientMessage, { type: 'act' }>;
type Report = Extract<ClientMessage, { type: 'report' }>;
type Managing = Exclude<ClientMessage, Act | Report | { readonly type: 'askRelief' }>;

export function attachCampaignServer(http: Server, options: CampaignServerOptions): CampaignServer {
  const { shelf } = options;
  const dice = options.random ?? Math.random;
  const upToDate = options.upToDate ?? ((state: GameState) => state);
  const sockets = new WebSocketServer({ noServer: true, maxPayload: LARGEST_MESSAGE_BYTES });
  const sittings = new Map<WebSocket, Sitting>();
  const alive = new WeakSet<WebSocket>();
  const simulations = new Map<string, Simulation>();
  let simulationCount = 0;
  const loaded = upToDate(shelf.load(MAIN_CAMPAIGN));
  const repo = options.world;
  const serverDigest = worldDigest(worldOf(loaded));
  const takesRepo =
    repo !== undefined && serverDigest !== worldDigest(repo.content) && serverDigest === repo.base;
  if (repo && !takesRepo && serverDigest !== worldDigest(repo.content)) {
    (options.warn ?? (() => {}))(
      'The world on the server changed since it was last pulled: keeping it. Pull it into the code before deploying world changes.',
    );
  }
  const fromRepo = (state: GameState): GameState =>
    takesRepo && repo ? withWorldOf(state, { ...state, ...repo.content }) : state;
  const first: Table = { shared: fromRepo(loaded), personal: {} };
  if (first.shared !== loaded) {
    shelf.save(MAIN_CAMPAIGN, first.shared);
  }
  const tables = new Map<string, Table>([[MAIN_CAMPAIGN, first]]);
  for (const { id } of shelf.list()) {
    if (id !== MAIN_CAMPAIGN) {
      const shared = withWorldOf(upToDate(shelf.load(id)), first.shared);
      tables.set(id, { shared, personal: {} });
      if (takesRepo) {
        shelf.save(id, shared);
      }
    }
  }

  const tableOf = (campaign: string): Table =>
    tables.get(campaign) ?? tables.get(MAIN_CAMPAIGN) ?? first;
  const masterLogin = options.masterLogin ?? MASTER_LOGIN;
  const placeOf = (login: string) =>
    campaignOfPlayer(shelf.list(), shelf.players(), (id) => tables.get(id)?.shared, login);
  const summaries = (): CampaignSummary[] => {
    const logins = new Set([
      ...Object.keys(shelf.players()),
      ...[...tables.values()].flatMap((table) => loginsOf(table.shared)),
    ]);
    logins.delete(masterLogin);
    return shelf.list().map((info) =>
      summaryOf(
        info,
        tableOf(info.id).shared,
        [...logins].filter((login) => placeOf(login) === info.id),
      ),
    );
  };
  const relief = reliefMaker();
  if (options.reliefAtStart) {
    relief
      .imagesFor(first.shared.world)
      .catch((error) => (options.warn ?? (() => {}))(`The world relief failed: ${String(error)}`));
  }
  const send = (socket: WebSocket, message: ServerMessage) => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  };
  const refuse = (socket: WebSocket) => send(socket, { type: 'refused', reason: 'not_allowed' });
  const campaignFor = (seat: Seat): string => {
    if (seat.role === 'master') {
      const simulating = [...simulations].find(([, each]) => each.login === seat.login)?.[0];
      if (simulating) {
        return simulating;
      }
      const kept = shelf.masters()[seat.login];
      return kept && tables.has(kept) ? kept : MAIN_CAMPAIGN;
    }
    return placeOf(seat.login) ?? MAIN_CAMPAIGN;
  };
  const welcome = (socket: WebSocket, sitting: Sitting) => {
    const simulation = simulations.get(sitting.campaign);
    const info = simulation
      ? { id: sitting.campaign, name: text('simulation_campaign', { fight: simulation.name }) }
      : shelf.list().find((each) => each.id === sitting.campaign);
    send(socket, {
      type: 'welcome',
      seat: sitting.seat,
      state: viewOf(tableOf(sitting.campaign), sitting.seat),
      ...(info ? { campaign: info } : {}),
      campaigns: sitting.seat.role === 'master' ? summaries() : [],
    });
  };
  const tellMasters = () => {
    const campaigns = summaries();
    for (const [socket, sitting] of sittings) {
      if (sitting.seat.role === 'master') {
        send(socket, { type: 'campaigns', campaigns });
      }
    }
  };
  const keep = (campaign: string, table: Table) => {
    tables.set(campaign, table);
    if (!isSimulation(campaign)) {
      shelf.save(campaign, table.shared);
    }
  };
  const tellCampaign = (campaign: string, changes: readonly Change[]) => {
    for (const [socket, sitting] of sittings) {
      if (sitting.campaign === campaign) {
        send(socket, {
          type: 'changes',
          changes: changesFor(changes, tableOf(campaign).shared, sitting.seat),
        });
      }
    }
  };
  const change = (campaign: string, next: GameState) => {
    const table = tableOf(campaign);
    const changes = changesBetween(table.shared, next);
    if (changes.length > 0) {
      keep(campaign, { ...table, shared: next });
      tellCampaign(campaign, changes);
    }
  };
  const followLinks = (campaign: string, before: GameState, after: GameState) => {
    const was = loginsOf(before);
    const now = loginsOf(after);
    for (const login of now.filter((each) => !was.includes(each))) {
      shelf.assign(login, campaign);
    }
    for (const login of was.filter((each) => !now.includes(each))) {
      if (shelf.players()[login] === campaign) {
        shelf.assign(login, null);
      }
    }
  };
  const shareWorld = (from: string, changes: readonly Change[]) => {
    if (isSimulation(from)) {
      return;
    }
    for (const [campaign, table] of tables) {
      if (campaign === from || isSimulation(campaign)) {
        continue;
      }
      const theirs = worldChangesFor(table.shared, changes);
      if (theirs.length === 0) {
        continue;
      }
      keep(campaign, { ...table, shared: withChanges(table.shared, theirs) });
      tellCampaign(campaign, theirs);
    }
  };
  const reseatPlayers = () => {
    for (const [socket, sitting] of sittings) {
      if (sitting.seat.role !== 'player') {
        continue;
      }
      const campaign = campaignFor(sitting.seat);
      if (campaign !== sitting.campaign) {
        sitting.campaign = campaign;
        welcome(socket, sitting);
      }
    }
  };

  const machine = createMachineRunner({
    awake: (campaign) =>
      tables.has(campaign) &&
      (simulations.has(campaign) || tableOf(campaign).shared.playMode === 'videogame'),
    plan: (campaign) => {
      const view = viewOf(tableOf(campaign), MACHINE_SEAT);
      const actions = machineActions(
        view,
        dice,
        Date.now(),
        MACHINE_WORDS,
        simulations.has(campaign),
      );
      return machineSteps(actions, view);
    },
    perform: (campaign, action) => perform(campaign, MACHINE_SEAT, action).kind !== 'refused',
    pause: MACHINE_PAUSE_MILLISECONDS,
    movePause: MACHINE_MOVE_PAUSE_MILLISECONDS,
    walkPause: (campaign, step) => walkMilliseconds(viewOf(tableOf(campaign), MACHINE_SEAT), step),
  });
  const wakeMachine = machine.wake;
  const perform = (campaign: string, seat: Seat, action: Act['action']): Outcome => {
    const before = tableOf(campaign).shared;
    const outcome = playAt(tableOf(campaign), seat, action, options.warn, dice);
    if (outcome.kind === 'refused') {
      return outcome;
    }
    if (outcome.changes.length === 0) {
      tables.set(campaign, outcome.table);
    } else {
      keep(campaign, outcome.table);
    }
    for (const [other, otherSitting] of sittings) {
      if (otherSitting.campaign !== campaign) {
        continue;
      }
      const own = otherSitting.seat.login === seat.login;
      if (outcome.changes.length > 0 || own) {
        send(other, {
          type: 'changes',
          changes: changesFor(outcome.changes, outcome.table.shared, otherSitting.seat),
          ...(own ? { hand: outcome.hand } : {}),
        });
      }
    }
    shareWorld(campaign, outcome.changes);
    if (outcome.changes.some((each) => each.field === 'characters')) {
      followLinks(campaign, before, outcome.table.shared);
      reseatPlayers();
      tellMasters();
    }
    if (outcome.changes.length > 0) {
      wakeMachine(campaign);
      finishSimulation(campaign);
    }
    return outcome;
  };

  const act = (socket: WebSocket, sitting: Sitting, message: Act) => {
    const outcome = perform(sitting.campaign, sitting.seat, message.action);
    if (outcome.kind === 'refused') {
      send(socket, { type: 'refused', reason: outcome.reason });
    }
  };

  const putHandBack = (sitting: Sitting) => {
    const stillThere = [...sittings.values()].some(
      (other) =>
        other !== sitting &&
        other.seat.login === sitting.seat.login &&
        other.campaign === sitting.campaign,
    );
    const back = stillThere ? null : returnHand(tableOf(sitting.campaign), sitting.seat);
    if (back?.kind === 'changed') {
      keep(sitting.campaign, back.table);
      tellCampaign(sitting.campaign, back.changes);
    }
  };

  const join = (socket: WebSocket, sitting: Sitting, campaign: string) => {
    sitting.campaign = campaign;
    if (!isSimulation(campaign)) {
      shelf.keepMasterAt(sitting.seat.login, campaign);
    }
    welcome(socket, sitting);
  };

  const endSimulation = (campaign: string, result?: SimulationResult) => {
    const simulation = simulations.get(campaign);
    if (!simulation) {
      return;
    }
    simulations.delete(campaign);
    tables.delete(campaign);
    const back = tables.has(simulation.from) ? simulation.from : MAIN_CAMPAIGN;
    for (const [other, sitting] of sittings) {
      if (sitting.campaign === campaign) {
        join(other, sitting, back);
        if (result) {
          send(other, { type: 'simulated', result });
        }
      }
    }
  };

  function finishSimulation(campaign: string) {
    const simulation = simulations.get(campaign);
    const outcome = simulation && simulationOutcome(tableOf(campaign).shared, simulation.start);
    if (!simulation || !outcome) {
      return;
    }
    const result: SimulationResult = {
      at: new Date().toISOString(),
      login: simulation.login,
      scenario: simulation.scenario,
      name: simulation.name,
      choice: simulation.choice,
      gear: simulation.gear,
      ...outcome,
    };
    shelf.keepSimulation(result);
    endSimulation(campaign, result);
  }

  const simulate = (socket: WebSocket, sitting: Sitting, scenario: string, choice: GearChoice) => {
    const started = simulationStart(tableOf(MAIN_CAMPAIGN).shared, scenario, choice);
    if (!started) {
      refuse(socket);
      return;
    }
    const from = isSimulation(sitting.campaign)
      ? (simulations.get(sitting.campaign)?.from ?? MAIN_CAMPAIGN)
      : sitting.campaign;
    for (const [campaign, each] of [...simulations]) {
      if (each.login === sitting.seat.login) {
        endSimulation(campaign);
      }
    }
    simulationCount += 1;
    const campaign = `${SIMULATION_PREFIX}${simulationCount}`;
    const { state, ...rest } = started;
    tables.set(campaign, { shared: state, personal: {} });
    simulations.set(campaign, { ...rest, login: sitting.seat.login, from, scenario, choice });
    join(socket, sitting, campaign);
    wakeMachine(campaign);
  };

  const assign = (socket: WebSocket, login: string, campaign: string | null) => {
    if (!isLogin(login) || login === masterLogin || (campaign !== null && !tables.has(campaign))) {
      refuse(socket);
      return;
    }
    if (campaign === null) {
      const was = placeOf(login);
      shelf.assign(login, null);
      if (was) {
        change(was, withoutPlayer(tableOf(was).shared, login));
      }
    } else {
      const was = placeOf(login);
      shelf.assign(login, campaign);
      if (was && was !== campaign) {
        change(was, withoutPlayer(tableOf(was).shared, login));
      }
      change(campaign, withPlayerCharacter(tableOf(campaign).shared, login, options.character));
    }
    reseatPlayers();
    tellMasters();
  };

  const restart = (socket: WebSocket, campaign: string) => {
    if (!tables.has(campaign)) {
      refuse(socket);
      return;
    }
    const players = summaries().find((each) => each.id === campaign)?.players ?? [];
    shelf.keepCopy(campaign, 'restarted');
    const before = tableOf(campaign).shared;
    const fresh = options.fresh();
    const started = {
      ...fresh,
      playMode: before.playMode,
      characters:
        players.length > 0
          ? Object.fromEntries(
              Object.entries(fresh.characters).filter(([, character]) => character.player),
            )
          : fresh.characters,
    };
    const joined = players.reduce(
      (state, { login }) => withPlayerCharacter(state, login, options.character),
      newCampaignState(tableOf(MAIN_CAMPAIGN).shared, started),
    );
    const shared =
      joined.selected in joined.characters
        ? joined
        : { ...joined, selected: Object.keys(joined.characters)[0] ?? joined.selected };
    keep(campaign, { shared, personal: {} });
    wakeMachine(campaign);
    for (const { login } of players) {
      shelf.assign(login, campaign);
    }
    for (const [other, sitting] of sittings) {
      if (sitting.campaign === campaign) {
        welcome(other, sitting);
      }
    }
    tellMasters();
  };

  const restoreCopy = (socket: WebSocket, campaign: string, copy: string) => {
    const saved = tables.has(campaign) ? shelf.readCopy(campaign, copy) : null;
    if (!saved) {
      refuse(socket);
      return;
    }
    shelf.keepCopy(campaign, 'replaced');
    const before = tableOf(campaign).shared;
    const shared = withWorldOf(upToDate(saved), before);
    keep(campaign, { shared, personal: {} });
    followLinks(campaign, before, shared);
    wakeMachine(campaign);
    for (const [other, sitting] of sittings) {
      if (sitting.campaign === campaign) {
        welcome(other, sitting);
      }
    }
    reseatPlayers();
    tellMasters();
  };

  const remove = (socket: WebSocket, campaign: string) => {
    if (campaign === MAIN_CAMPAIGN || !tables.has(campaign)) {
      refuse(socket);
      return;
    }
    tables.delete(campaign);
    shelf.remove(campaign);
    for (const [other, sitting] of sittings) {
      if (sitting.seat.role === 'master' && sitting.campaign === campaign) {
        join(other, sitting, MAIN_CAMPAIGN);
      }
    }
    reseatPlayers();
    tellMasters();
  };

  const manage = (socket: WebSocket, sitting: Sitting, message: Managing) => {
    if (sitting.seat.role !== 'master') {
      refuse(socket);
      return;
    }
    if (message.type === 'exportWorld') {
      send(socket, { type: 'world', world: writtenWorld(worldOf(tableOf(MAIN_CAMPAIGN).shared)) });
      return;
    }
    if (message.type === 'listCopies') {
      if (tables.has(message.campaign)) {
        send(socket, {
          type: 'copies',
          campaign: message.campaign,
          copies: shelf.copies(message.campaign),
        });
      } else {
        refuse(socket);
      }
      return;
    }
    if (message.type === 'restoreCopy') {
      restoreCopy(socket, message.campaign, message.copy);
      return;
    }
    if (message.type === 'simulate') {
      simulate(socket, sitting, message.scenario, message.choice);
      return;
    }
    if (message.type === 'leaveSimulation') {
      endSimulation(sitting.campaign);
      return;
    }
    if (message.type === 'exportSimulations') {
      send(socket, { type: 'simulations', results: shelf.simulations(message.since) });
      return;
    }
    if (message.type === 'exportReports') {
      send(socket, { type: 'reports', reports: shelf.reports(message.since) });
      return;
    }
    if (message.type === 'join') {
      if (tables.has(message.campaign)) {
        join(socket, sitting, message.campaign);
      } else {
        refuse(socket);
      }
      return;
    }
    if (message.type === 'assignPlayer') {
      assign(socket, message.login, message.campaign);
      return;
    }
    if (message.type === 'restartCampaign') {
      restart(socket, message.campaign);
      return;
    }
    if (message.type === 'deleteCampaign') {
      remove(socket, message.campaign);
      return;
    }
    const name = campaignName(message.name);
    if (!name) {
      refuse(socket);
      return;
    }
    if (message.type === 'createCampaign') {
      const info = { id: freshCampaignId(shelf.list().map((each) => each.id)), name };
      const shared = withSetup(
        newCampaignState(tableOf(MAIN_CAMPAIGN).shared, options.fresh()),
        message.setup ?? TABLE_SETUP,
      );
      shelf.add(info, shared);
      tables.set(info.id, { shared, personal: {} });
      join(socket, sitting, info.id);
    } else if (tables.has(message.campaign)) {
      shelf.rename(message.campaign, name);
    } else {
      refuse(socket);
      return;
    }
    tellMasters();
  };

  sockets.on('connection', (socket: WebSocket, request: IncomingMessage) => {
    const seat = seatOf(options.loginOf(request), options.masterLogin);
    if (!seat) {
      socket.close(NO_LOGIN_CLOSE, 'no login');
      return;
    }
    const sitting: Sitting = { seat, campaign: campaignFor(seat) };
    sittings.set(socket, sitting);
    alive.add(socket);
    socket.on('pong', () => alive.add(socket));
    welcome(socket, sitting);
    socket.on('message', (data, isBinary) => {
      const message = isBinary ? null : parseClientMessage(data.toString());
      if (!message) {
        return;
      }
      try {
        if (message.type === 'act') {
          act(socket, sitting, message);
        } else if (message.type === 'report') {
          shelf.keepReport({
            at: new Date().toISOString(),
            login: sitting.seat.login,
            campaign: sitting.campaign,
            version: message.version,
            text: message.text,
            state: JSON.parse(serializeState(tableOf(sitting.campaign).shared)),
          });
          send(socket, { type: 'reported' });
        } else if (message.type === 'askRelief') {
          relief
            .imagesFor(tableOf(MAIN_CAMPAIGN).shared.world)
            .then((images) => send(socket, { type: 'relief', ...images }))
            .catch((error) =>
              (options.warn ?? (() => {}))(`The world relief failed: ${String(error)}`),
            );
        } else {
          manage(socket, sitting, message);
        }
      } catch (error) {
        (options.warn ?? (() => {}))(
          `A message from ${sitting.seat.login} failed: ${String(error)}`,
        );
      }
    });
    socket.on('close', () => {
      sittings.delete(socket);
      putHandBack(sitting);
    });
  });

  const upgrade = (request: IncomingMessage, stream: Duplex, head: Buffer) => {
    if (new URL(request.url ?? '/', 'http://localhost').pathname !== CAMPAIGN_PATH) {
      if (options.refuseOtherPaths) {
        stream.destroy();
      }
      return;
    }
    sockets.handleUpgrade(request, stream, head, (socket) =>
      sockets.emit('connection', socket, request),
    );
  };
  http.on('upgrade', upgrade);

  for (const campaign of tables.keys()) {
    wakeMachine(campaign);
  }

  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!alive.has(socket)) {
        socket.terminate();
        continue;
      }
      alive.delete(socket);
      socket.ping();
    }
  }, HEARTBEAT_MILLISECONDS);

  return {
    close() {
      for (const [socket, sitting] of [...sittings]) {
        sittings.delete(socket);
        putHandBack(sitting);
      }
      clearInterval(heartbeat);
      machine.stop();
      http.off('upgrade', upgrade);
      for (const socket of sockets.clients) {
        socket.terminate();
      }
      sockets.close();
    },
  };
}
