import { describe, expect, it } from 'vitest';
import type { MountNews } from '../../src/core/mounts/mounts.ts';
import { createStore } from '../../src/core/state/store.ts';
import { onMountNews } from '../../src/ui/mountNews.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('mount news waiting when a player opens the game (S 23 browser check)', () => {
  it('shows at once, and only once for the same news', () => {
    const news: MountNews = { mount: 'mount_mule', from: 0, to: 1 };
    const store = createStore({ ...startedCampaign(), mountNews: news });
    const seen: MountNews[] = [];
    onMountNews(store, (_, shown) => seen.push(shown));
    expect(seen).toEqual([news]);
    store.dispatch({
      type: 'selectCharacter',
      id: Object.keys(store.getState().characters)[0] ?? '',
    });
    expect(seen).toEqual([news]);
  });
});
