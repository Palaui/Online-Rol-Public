import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { bookOutline, LOOSE } from '../../src/ui/bookOutline.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const player = (state: GameState): GameState => ({ ...state, profile: 'player' });

describe('the book (Screens 8)', () => {
  it('opens every chapter with its index, and gives the master a page for every family', () => {
    const state = master();
    const pages = bookOutline(state);
    expect(
      pages
        .filter((page) => page.section === null && page.entry === null)
        .map((page) => page.chapter),
    ).toEqual([
      'quests',
      'groups',
      'decisions',
      'notes',
      'gems',
      'weapons',
      'bestiary',
      'places',
      'looks',
      'mounts',
    ]);
    const families = pages.filter((page) => page.section !== null && page.entry === null);
    expect(families.filter((page) => page.chapter === 'gems')).toHaveLength(
      Object.keys(state.gemFamilies).length,
    );
    expect(families.filter((page) => page.chapter === 'bestiary')).toHaveLength(
      Object.keys(state.monsterFamilies).length,
    );
  });

  it('shows players only the quests they took, in progress before done', () => {
    const player = {
      ...reduce(reduce(master(), { type: 'acceptQuest', quest: 'quest_mine_riches' }), {
        type: 'acceptQuest',
        quest: 'quest_foreman_book',
      }),
      profile: 'player' as const,
    };
    const done = reduce(
      { ...player, profile: 'master' },
      { type: 'completeQuest', quest: 'quest_mine_riches' },
    );
    expect(
      bookOutline({ ...done, profile: 'player' })
        .filter((page) => page.chapter === 'quests' && page.entry !== null)
        .map((page) => page.entry),
    ).toEqual(['quest_foreman_book', 'quest_mine_riches']);
  });

  it('gives every piece, monster and place its own page, after its family', () => {
    const state = master();
    const pages = bookOutline(state);
    const entries = (chapter: string) =>
      pages.filter((page) => page.chapter === chapter && page.entry !== null);
    expect(entries('gems')).toHaveLength(Object.keys(state.gems).length);
    expect(entries('weapons')).toHaveLength(Object.keys(state.weapons).length);
    expect(entries('bestiary')).toHaveLength(Object.keys(state.monsters).length);
    expect(entries('places')).toHaveLength(Object.keys(state.places).length);
    expect(entries('quests')).toHaveLength(Object.keys(state.quests).length);
    expect(entries('looks')).toHaveLength(Object.keys(state.looks).length);
    const goats = pages.findIndex((page) => page.section === 'family_monster_goats');
    expect(pages.slice(goats + 1, goats + 4).map((page) => page.entry)).toEqual([
      'monster_wild_goat',
      'monster_wild_buck',
      'monster_old_buck',
    ]);
  });

  it('shows players only what they know, with a «?» page for unknown members', () => {
    const state = player(master());
    const pages = bookOutline(state);
    const entries = (chapter: string) =>
      pages.filter((page) => page.chapter === chapter && page.entry).map((page) => page.entry);
    expect(entries('bestiary')).toEqual([]);
    expect(new Set(entries('weapons'))).toEqual(
      new Set(state.creation?.weapons.map((weapon) => weapon.weapon)),
    );
    expect(entries('gems')).toContain('gem_passive_brave_heart');
    const known: GameState = {
      ...state,
      revealed: { ...state.revealed, monster: ['monster_wild_goat'] },
    };
    expect(
      bookOutline(known).filter((page) => page.chapter === 'bestiary' && page.section !== null),
    ).toEqual([
      { chapter: 'bestiary', section: 'family_monster_goats', entry: null },
      { chapter: 'bestiary', section: 'family_monster_goats', entry: 'monster_wild_goat' },
      { chapter: 'bestiary', section: 'family_monster_goats', entry: 'monster_wild_buck' },
      { chapter: 'bestiary', section: 'family_monster_goats', entry: 'monster_old_buck' },
    ]);
    const places = bookOutline(known).filter((page) => page.chapter === 'places' && page.entry);
    expect(places.length).toBeGreaterThan(0);
    expect(places.every((page) => page.entry && known.places[page.entry]?.discovered)).toBe(true);
  });

  it('keeps a last family page for pieces without a family', () => {
    const state = master();
    const loose: GameState = {
      ...state,
      monsters: Object.fromEntries(
        Object.entries(state.monsters).map(([id, monster]) => [
          id,
          id === 'monster_grey_wolf' ? { ...monster, family: null } : monster,
        ]),
      ),
    };
    const bestiary = bookOutline(loose).filter((page) => page.chapter === 'bestiary');
    expect(bestiary.slice(-2)).toEqual([
      { chapter: 'bestiary', section: LOOSE, entry: null },
      { chapter: 'bestiary', section: LOOSE, entry: 'monster_grey_wolf' },
    ]);
  });

  it('shows a player only the looks someone in the party owns', () => {
    const state = { ...master(), profile: 'player' as const };
    const looks = (shown: typeof state) =>
      bookOutline(shown).filter((page) => page.chapter === 'looks' && page.entry !== null);
    expect(looks(state)).toHaveLength(0);
    const aina = state.characters.character_nil;
    if (!aina) {
      throw new Error('missing Nil');
    }
    const owning = {
      ...state,
      characters: { ...state.characters, character_nil: { ...aina, owned: ['look_crown'] } },
    };
    expect(looks(owning).map((page) => page.entry)).toEqual(['look_crown']);
  });

  it('lists every mount for the master, and players only the ones they own', () => {
    const state = master();
    const mounts = (seen: GameState) =>
      bookOutline(seen).filter((page) => page.chapter === 'mounts' && page.entry !== null);
    expect(mounts(state)).toHaveLength(Object.keys(state.mounts).length);
    expect(mounts(player(state))).toHaveLength(0);
    const riding = {
      ...state,
      stable: { owned: { mount_mule: { tier: 0 } }, riding: 'mount_mule' },
    };
    expect(mounts(player(riding)).map((page) => page.entry)).toEqual(['mount_mule']);
  });
});
