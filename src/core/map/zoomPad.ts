type ZoomListener = (factor: number) => void;

export interface ZoomPad {
  readonly nudge: (factor: number) => void;
  readonly subscribe: (listener: ZoomListener) => () => void;
}

export const ZOOM_STEP = 1.4;

export function createZoomPad(): ZoomPad {
  const listeners = new Set<ZoomListener>();
  return {
    nudge: (factor) => {
      for (const listener of listeners) {
        listener(factor);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
