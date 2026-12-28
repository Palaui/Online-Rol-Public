import type { Action } from '../src/core/state/actions.ts';

type Cancel = () => void;
type Schedule = (wait: number, then: () => void) => Cancel;

interface MachineParts {
  readonly awake: (campaign: string) => boolean;
  readonly plan: (campaign: string) => readonly (readonly Action[])[];
  readonly perform: (campaign: string, action: Action) => boolean;
  readonly pause: number;
  readonly movePause: number;
  readonly walkPause?: (campaign: string, step: readonly Action[]) => number;
  readonly schedule?: Schedule;
}

interface MachineRunner {
  readonly wake: (campaign: string) => void;
  readonly stop: () => void;
}

const timeout: Schedule = (wait, then) => {
  const timer = setTimeout(then, wait);
  return () => clearTimeout(timer);
};

export function createMachineRunner(parts: MachineParts): MachineRunner {
  const schedule = parts.schedule ?? timeout;
  const pending = new Map<string, Cancel>();
  const later = (campaign: string, wait: number, then: () => void) => {
    pending.get(campaign)?.();
    pending.set(
      campaign,
      schedule(wait, () => {
        pending.delete(campaign);
        if (parts.awake(campaign)) {
          then();
        }
      }),
    );
  };
  const play = (campaign: string, steps: readonly (readonly Action[])[]) => {
    const [step, ...rest] = steps;
    const walking = step ? (parts.walkPause?.(campaign, step) ?? 0) : 0;
    for (const action of step ?? []) {
      if (!parts.perform(campaign, action)) {
        wake(campaign);
        return;
      }
    }
    if (rest.length > 0) {
      later(campaign, parts.movePause + walking, () => play(campaign, rest));
    }
  };
  const wake = (campaign: string) => {
    if (pending.has(campaign) || !parts.awake(campaign)) {
      return;
    }
    later(campaign, parts.pause, () => play(campaign, parts.plan(campaign)));
  };
  return {
    wake,
    stop: () => {
      for (const cancel of pending.values()) {
        cancel();
      }
      pending.clear();
    },
  };
}
