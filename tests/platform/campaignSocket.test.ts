import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type ConnectionStatus,
  connectCampaign,
  FIRST_CONNECT_WAIT_MILLISECONDS,
} from '../../src/platform/campaignSocket.ts';

const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 3;

class FakeSocket {
  static readonly CONNECTING = CONNECTING;
  static readonly OPEN = OPEN;
  static made: FakeSocket[] = [];
  readyState = CONNECTING;
  private readonly listeners = new Map<string, ((event: { code?: number }) => void)[]>();

  constructor() {
    FakeSocket.made.push(this);
  }

  addEventListener(type: string, listener: (event: { code?: number }) => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  emit(type: string, event: { code?: number } = {}): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  open(): void {
    this.readyState = OPEN;
    this.emit('open');
  }

  close(): void {
    this.readyState = CLOSED;
    this.emit('close', { code: 1006 });
  }

  send(): void {}
}

describe('connecting to the campaign server (Platforms 2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeSocket.made = [];
    vi.stubGlobal('window', globalThis);
    vi.stubGlobal('WebSocket', FakeSocket);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('tries a fresh connection when one hangs, without waiting for the system', () => {
    const statuses: ConnectionStatus[] = [];
    connectCampaign(
      'wss://test/ws',
      4401,
      () => {},
      (status) => statuses.push(status),
    );
    expect(FakeSocket.made).toHaveLength(1);
    vi.advanceTimersByTime(FIRST_CONNECT_WAIT_MILLISECONDS);
    expect(FakeSocket.made).toHaveLength(2);
    expect(statuses).not.toContain('lost');
    FakeSocket.made[1]?.open();
    vi.advanceTimersByTime(FIRST_CONNECT_WAIT_MILLISECONDS * 10);
    expect(FakeSocket.made).toHaveLength(2);
    expect(statuses.at(-1)).toBe('open');
  });

  it('waits longer each time a connection hangs again', () => {
    connectCampaign(
      'wss://test/ws',
      4401,
      () => {},
      () => {},
    );
    vi.advanceTimersByTime(FIRST_CONNECT_WAIT_MILLISECONDS);
    expect(FakeSocket.made).toHaveLength(2);
    vi.advanceTimersByTime(FIRST_CONNECT_WAIT_MILLISECONDS);
    expect(FakeSocket.made).toHaveLength(2);
    vi.advanceTimersByTime(FIRST_CONNECT_WAIT_MILLISECONDS);
    expect(FakeSocket.made).toHaveLength(3);
  });
});
