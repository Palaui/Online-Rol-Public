import { afterEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_CHARACTER } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import type { Store } from '../../src/core/state/store.ts';
import { currentWork } from '../../src/ui/workTable.ts';
import { startedCampaign } from '../content/startingParty.ts';

interface FakeElement {
  tagName: string;
  className: string;
  innerHTML: string;
  type: string;
  disabled: boolean;
  readonly children: (FakeElement | string)[];
  append: (...items: (FakeElement | string)[]) => void;
  addEventListener: () => void;
  setAttribute: () => void;
}

function fakeElement(tagName: string): FakeElement {
  const children: (FakeElement | string)[] = [];
  return {
    tagName,
    className: '',
    innerHTML: '',
    type: '',
    disabled: false,
    children,
    append: (...items) => children.push(...items),
    addEventListener: () => undefined,
    setAttribute: () => undefined,
  };
}

function find(root: FakeElement, className: string): FakeElement | undefined {
  if (root.className === className) {
    return root;
  }
  for (const child of root.children) {
    const found = typeof child === 'string' ? undefined : find(child, className);
    if (found) {
      return found;
    }
  }
  return undefined;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the work on the table (S 20)', () => {
  it('draws the icon of the piece, not its markup as text', () => {
    vi.stubGlobal('document', { createElement: fakeElement });
    const base = startedCampaign();
    const state: GameState = {
      ...base,
      home: {
        ...base.home,
        works: {
          alchemy: {
            recipe: 'potion_white',
            by: SAMPLE_CHARACTER,
            ready: base.journey.time + 60,
            piece: { kind: 'gem', gem: 'gem_consumable_potion' },
          },
        },
      },
    };
    const store = { getState: () => state, dispatch: () => undefined } as unknown as Store;
    const [shown] = currentWork(store, state, SAMPLE_CHARACTER, 'alchemy') as unknown as [
      FakeElement,
    ];
    const icon = shown && find(shown, 'work-table__icon');
    expect(icon?.innerHTML.startsWith('<svg')).toBe(true);
    expect(icon?.children).toEqual([]);
  });
});
