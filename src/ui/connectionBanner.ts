import { text } from '../content/text/texts.ts';
import type { Refusal } from '../core/online/table.ts';
import type { ConnectionStatus } from '../platform/campaignSocket.ts';
import { element } from './dom.ts';

const SHOWN_MILLISECONDS = 3500;

interface ConnectionBanner {
  status(status: ConnectionStatus): void;
  refused(reason: Refusal): void;
}

export function createConnectionBanner(root: HTMLElement): ConnectionBanner {
  const banner = element('p', 'map-toast connection-banner');
  banner.setAttribute('role', 'status');
  banner.hidden = true;
  root.append(banner);
  let hideLater: number | undefined;
  const say = (message: string, lasting: boolean) => {
    window.clearTimeout(hideLater);
    banner.textContent = message;
    banner.hidden = false;
    if (!lasting) {
      hideLater = window.setTimeout(() => {
        banner.hidden = true;
      }, SHOWN_MILLISECONDS);
    }
  };
  return {
    status(status) {
      if (status === 'open') {
        banner.hidden = true;
        return;
      }
      say(text(`online_${status}`), true);
    },
    refused(reason) {
      if (reason !== 'no_change') {
        say(text(`online_refused_${reason}`), false);
      }
    },
  };
}
