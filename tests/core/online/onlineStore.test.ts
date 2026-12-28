import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  createOnlineStore,
  RELIEF_WAIT_MILLISECONDS,
  REPORT_WAIT_MILLISECONDS,
} from '../../../src/core/online/onlineStore.ts';
import {
  type ClientMessage,
  LONGEST_REPORT,
  parseClientMessage,
  type ReliefImages,
} from '../../../src/core/online/protocol.ts';
import { seatOf } from '../../../src/core/online/seats.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const HEART = 'gem_passive_brave_heart';

function campaign(): GameState {
  const fresh = sampleCampaign();
  const aina = fresh.characters[SAMPLE_CHARACTER];
  if (!aina) {
    throw new Error('missing Nil');
  }
  return {
    ...fresh,
    characters: { ...fresh.characters, [SAMPLE_CHARACTER]: { ...aina, player: 'nil' } },
  };
}

function storeFor(login: string) {
  const seat = seatOf(login);
  if (!seat) {
    throw new Error('no seat');
  }
  const sent: Action[] = [];
  const store = createOnlineStore(seat, campaign(), (action) => sent.push(action));
  return { store, sent };
}

describe('playing the server’s campaign (Platforms 2.2)', () => {
  it('sits a player on their own character, as a player, and keeps them there', () => {
    const { store, sent } = storeFor('nil');
    expect(store.getState().selected).toBe(SAMPLE_CHARACTER);
    expect(store.getState().profile).toBe('player');
    store.dispatch({ type: 'setProfile', profile: 'master' });
    store.dispatch({ type: 'selectCharacter', id: 'character_lluc' });
    expect(store.getState().profile).toBe('player');
    expect(store.getState().selected).toBe(SAMPLE_CHARACTER);
    expect(sent).toEqual([]);
  });

  it('tells the server which character a player carries in the videogame (playtest)', () => {
    const seat = seatOf('nil');
    if (!seat) {
      throw new Error('no seat');
    }
    const sent: Action[] = [];
    const store = createOnlineStore(seat, { ...campaign(), playMode: 'videogame' }, (action) =>
      sent.push(action),
    );
    store.dispatch({ type: 'selectCharacter', id: 'character_lluc' });
    expect(store.getState().selected).toBe('character_lluc');
    expect(sent).toEqual([{ type: 'selectCharacter', id: 'character_lluc' }]);
  });

  it('keeps the master’s own screens at home and sends the rest to the server', () => {
    const { store, sent } = storeFor('master');
    store.dispatch({ type: 'selectCharacter', id: 'character_lluc' });
    expect(store.getState().selected).toBe('character_lluc');
    expect(sent).toEqual([]);
    const take: Action = { type: 'takeNew', piece: { kind: 'gem', gem: HEART } };
    store.dispatch(take);
    expect(store.getState().hand).toBeNull();
    expect(sent).toEqual([take]);
  });

  it('sends the master’s play mode to the server and lets the master switch views in any mode', () => {
    const { store, sent } = storeFor('master');
    store.dispatch({ type: 'setProfile', profile: 'player' });
    store.dispatch({ type: 'setPlayMode', mode: 'videogame' });
    expect(sent).toEqual([{ type: 'setPlayMode', mode: 'videogame' }]);
    store.receive({ type: 'changes', changes: [{ field: 'playMode', value: 'videogame' }] });
    expect(store.getState().playMode).toBe('videogame');
    expect(store.getState().profile).toBe('player');
    store.dispatch({ type: 'setProfile', profile: 'master' });
    expect(store.getState().profile).toBe('master');
    const nil = storeFor('nil');
    nil.store.dispatch({ type: 'setPlayMode', mode: 'videogame' });
    nil.store.receive({ type: 'changes', changes: [{ field: 'playMode', value: 'videogame' }] });
    expect(nil.sent).toEqual([]);
    expect(nil.store.getState().playMode).toBe('videogame');
  });

  it('shows what the server says changed, with its own hand', () => {
    const { store } = storeFor('master');
    const pau = store.getState().characters.character_lluc;
    store.receive({
      type: 'changes',
      changes: [{ field: 'characters', id: 'character_lluc', value: { ...pau, wounds: 4 } }],
      hand: { kind: 'gem', gem: HEART },
    });
    expect(store.getState().characters.character_lluc?.wounds).toBe(4);
    expect(store.getState().hand).toEqual({ kind: 'gem', gem: HEART });
    expect(store.getState().profile).toBe('master');
  });

  it('knows the campaign it plays and the master’s list, and asks the server to change them', () => {
    const seat = seatOf('master');
    if (!seat) {
      throw new Error('no seat');
    }
    const told: unknown[] = [];
    const store = createOnlineStore(
      seat,
      campaign(),
      () => {},
      undefined,
      (message) => told.push(message),
    );
    const main = { id: 'main', name: 'La Vall', characters: [], players: [] };
    store.receive({
      type: 'welcome',
      seat,
      state: campaign(),
      campaign: { id: 'main', name: 'La Vall' },
      campaigns: [main],
    });
    expect(store.lobby.current()?.name).toBe('La Vall');
    const other = { ...campaign(), characters: {}, selected: 'character_1' };
    store.receive({ type: 'welcome', seat, state: other, campaign: { id: 'x', name: 'X' } });
    expect(store.getState().selected).toBe('character_1');
    expect(store.lobby.current()?.name).toBe('X');
    store.receive({
      type: 'welcome',
      seat,
      state: campaign(),
      campaign: { id: 'main', name: 'La Vall' },
    });
    let heard = 0;
    store.subscribe(() => {
      heard += 1;
    });
    store.receive({
      type: 'campaigns',
      campaigns: [main, { ...main, id: 'campaign_2', name: 'Proves' }],
    });
    expect(heard).toBe(1);
    expect(store.lobby.all().map((each) => each.name)).toEqual(['La Vall', 'Proves']);
    store.lobby.join('campaign_2');
    store.lobby.create('Altra', { mode: 'videogame', characters: 3 });
    store.lobby.rename('main', 'Estanyol');
    expect(told).toEqual([
      { type: 'join', campaign: 'campaign_2' },
      { type: 'createCampaign', name: 'Altra', setup: { mode: 'videogame', characters: 3 } },
      { type: 'renameCampaign', campaign: 'main', name: 'Estanyol' },
    ]);
  });
});

describe('the master following the party online (Mechanics 5.16)', () => {
  it('moves the master’s map to the floor the party went to, unless they looked elsewhere', () => {
    const { store } = storeFor('master');
    const [first, second, other] = Object.keys(store.getState().maps);
    if (!first || !second || !other) {
      throw new Error('maps missing');
    }
    const local = reduce(
      { ...store.getState(), profile: 'master' },
      {
        type: 'startFight',
        map: first,
        characters: Object.keys(store.getState().characters).slice(0, 1),
        monsters: [],
        exploring: true,
      },
    );
    const fight = { ...local.fight, map: first } as GameState['fight'];
    store.receive({ type: 'changes', changes: [{ field: 'fight', value: fight }] });
    store.dispatch({ type: 'viewMap', map: first });
    expect(store.getState().viewingMap).toBe(first);
    const moved = { ...fight, map: second } as GameState['fight'];
    store.receive({ type: 'changes', changes: [{ field: 'fight', value: moved }] });
    expect(store.getState().viewingMap).toBe(second);
    store.dispatch({ type: 'viewMap', map: other });
    const again = { ...fight, map: first } as GameState['fight'];
    store.receive({ type: 'changes', changes: [{ field: 'fight', value: again }] });
    expect(store.getState().viewingMap).toBe(other);
  });
});

describe('the world relief from the server (Platforms 2.2)', () => {
  const images: ReliefImages = {
    digest: 'd',
    width: 1,
    height: 1,
    under: '',
    surface: '',
    top: '',
    shores: [],
  };

  function masterStore() {
    const seat = seatOf('master');
    if (!seat) {
      throw new Error('no seat');
    }
    const told: ClientMessage[] = [];
    const store = createOnlineStore(
      seat,
      campaign(),
      () => {},
      undefined,
      (message) => told.push(message),
    );
    return { store, seat, told };
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for the relief again after the connection comes back', async () => {
    const { store, seat, told } = masterStore();
    const asked = store.askRelief?.();
    expect(told).toEqual([{ type: 'askRelief' }]);
    store.receive({ type: 'welcome', seat, state: campaign() });
    expect(told).toEqual([{ type: 'askRelief' }, { type: 'askRelief' }]);
    store.receive({ type: 'relief', ...images });
    await expect(asked).resolves.toEqual(images);
    store.receive({ type: 'welcome', seat, state: campaign() });
    expect(told).toHaveLength(2);
  });

  it('gives up waiting so the device paints the relief itself', async () => {
    vi.useFakeTimers();
    const { store, told } = masterStore();
    const asked = store.askRelief?.();
    const failed = expect(asked).rejects.toThrow();
    vi.advanceTimersByTime(RELIEF_WAIT_MILLISECONDS);
    await failed;
    void store.askRelief?.();
    expect(told).toEqual([{ type: 'askRelief' }, { type: 'askRelief' }]);
  });
});

describe('reporting a problem from the options (Platforms 2.4)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  function reporter() {
    const seat = seatOf('palaui');
    if (!seat) {
      throw new Error('no seat');
    }
    const told: ClientMessage[] = [];
    const store = createOnlineStore(
      seat,
      campaign(),
      () => {},
      () => {},
      (message) => told.push(message),
      'S 0.22.1',
    );
    return { store, told };
  }

  it('sends the words with the version and waits for the server to keep them', async () => {
    const { store, told } = reporter();
    const sent = store.report?.('No puc obrir la porta');
    expect(told).toEqual([{ type: 'report', text: 'No puc obrir la porta', version: 'S 0.22.1' }]);
    store.receive({ type: 'reported' });
    await expect(sent).resolves.toBeUndefined();
  });

  it('says it failed when the server never answers', async () => {
    vi.useFakeTimers();
    const { store } = reporter();
    const sent = store.report?.('Res');
    const failed = expect(sent).rejects.toThrow();
    vi.advanceTimersByTime(REPORT_WAIT_MILLISECONDS);
    await failed;
  });

  it('refuses empty or too long reports', () => {
    const report = (text: string) => JSON.stringify({ type: 'report', text, version: 'S' });
    expect(parseClientMessage(report('   '))).toBeNull();
    expect(parseClientMessage(report('a'.repeat(LONGEST_REPORT + 1)))).toBeNull();
    expect(parseClientMessage(report(' hola '))).toEqual({
      type: 'report',
      text: 'hola',
      version: 'S',
    });
  });
});

describe('the master’s fight simulations through the store (Season 25)', () => {
  it('asks the server to simulate or leave, and keeps the result it sends', () => {
    const seat = seatOf('master');
    if (!seat) {
      throw new Error('no seat');
    }
    const told: ClientMessage[] = [];
    const store = createOnlineStore(
      seat,
      campaign(),
      () => {},
      () => {},
      (message) => told.push(message),
    );
    store.lobby.simulate('fight_goat_meadow', 'stronger');
    store.lobby.leaveSimulation();
    expect(told).toEqual([
      { type: 'simulate', scenario: 'fight_goat_meadow', choice: 'stronger' },
      { type: 'leaveSimulation' },
    ]);
    expect(store.lobby.lastSimulation()).toBeNull();
    const heard = vi.fn();
    store.subscribe(heard);
    const result = {
      at: '2026-11-08T20:00:00.000Z',
      login: 'master',
      scenario: 'fight_goat_meadow',
      name: 'Prat de les Cabres',
      choice: 'stronger' as const,
      gear: 'seasoned',
      won: true,
      rounds: 4,
      healthLost: 0.25,
      fallen: 0,
      partySize: 4,
    };
    store.receive({ type: 'simulated', result });
    expect(store.lobby.lastSimulation()).toEqual(result);
    expect(heard).toHaveBeenCalled();
  });

  it('reads only known gear choices from a client', () => {
    const simulate = (choice: string) =>
      parseClientMessage(JSON.stringify({ type: 'simulate', scenario: 'fight_x', choice }));
    expect(simulate('muchStronger')).toEqual({
      type: 'simulate',
      scenario: 'fight_x',
      choice: 'muchStronger',
    });
    expect(simulate('godlike')).toBeNull();
  });
});
