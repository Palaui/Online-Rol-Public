import type { ClientMessage, ServerMessage } from '../core/online/protocol.ts';
import type { Action } from '../core/state/actions.ts';

export type ConnectionStatus = 'connecting' | 'open' | 'lost' | 'denied';

interface CampaignSocket {
  send(action: Action): void;
  tell(message: ClientMessage): void;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const FIRST_RETRY_MILLISECONDS = 1000;
const LONGEST_RETRY_MILLISECONDS = 10_000;
export const FIRST_CONNECT_WAIT_MILLISECONDS = 3000;
const LONGEST_CONNECT_WAIT_MILLISECONDS = 12_000;

export function campaignAddress(location: Location, path: string): string | null {
  const as = new URLSearchParams(location.search).get('as');
  if (LOCAL_HOSTS.includes(location.hostname) && !as) {
    return null;
  }
  const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const query = as ? `?as=${encodeURIComponent(as)}` : '';
  return `${scheme}//${location.host}${path}${query}`;
}

export function connectCampaign(
  address: string,
  refusedCode: number,
  onMessage: (message: ServerMessage) => void,
  onStatus: (status: ConnectionStatus) => void,
): CampaignSocket {
  let socket: WebSocket | null = null;
  let retry = FIRST_RETRY_MILLISECONDS;
  let connectWait = FIRST_CONNECT_WAIT_MILLISECONDS;
  const open = () => {
    onStatus('connecting');
    const next = new WebSocket(address);
    socket = next;
    let stalled = false;
    const stall = window.setTimeout(() => {
      if (next.readyState === WebSocket.CONNECTING) {
        stalled = true;
        connectWait = Math.min(connectWait * 2, LONGEST_CONNECT_WAIT_MILLISECONDS);
        next.close();
      }
    }, connectWait);
    next.addEventListener('open', () => {
      window.clearTimeout(stall);
      retry = FIRST_RETRY_MILLISECONDS;
      connectWait = FIRST_CONNECT_WAIT_MILLISECONDS;
      onStatus('open');
    });
    next.addEventListener('message', (event) => {
      if (typeof event.data === 'string') {
        onMessage(JSON.parse(event.data) as ServerMessage);
      }
    });
    next.addEventListener('close', (event) => {
      window.clearTimeout(stall);
      socket = null;
      if (stalled) {
        open();
        return;
      }
      if (event.code === refusedCode) {
        onStatus('denied');
        return;
      }
      onStatus('lost');
      window.setTimeout(open, retry);
      retry = Math.min(retry * 2, LONGEST_RETRY_MILLISECONDS);
    });
  };
  open();
  const tell = (message: ClientMessage) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  };
  return {
    send: (action) => tell({ type: 'act', action }),
    tell,
  };
}
