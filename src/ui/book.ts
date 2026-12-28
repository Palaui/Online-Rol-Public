import { type TextKey, text } from '../content/text/texts.ts';
import { LOOK_KINDS } from '../core/character/look.ts';
import { CREATURE_KINDS, creatureKindOf } from '../core/families/creatureKinds.ts';
import type { FamilyKind } from '../core/families/families.ts';
import { familiesOf } from '../core/families/families.ts';
import { MERGE_COPIES } from '../core/gems/devices.ts';
import { DAMAGE_KINDS, damageKind, GEM_TYPES, type Gem, type Weapon } from '../core/gems/gems.ts';
import { FILTER_KINDS, gemFacts, matchesFilter, weaponFacts } from '../core/gems/pieceFilter.ts';
import { BOOK_CHAPTERS, type BookChapter, type BookPage, type Brush } from '../core/map/brush.ts';
import { notesFor } from '../core/master/requests.ts';
import { isRevealed } from '../core/reveal/reveal.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { REGIONS, regionOf } from '../core/world/regions.ts';
import { monsterRow, openMonsterForm } from './bestiary.ts';
import {
  type EntryContent,
  type EntryContext,
  gemEntry,
  monsterEntry,
  placeEntry,
  weaponEntry,
} from './bookEntries.ts';
import { bookOutline, byRarity, LOOSE, sectionOf } from './bookOutline.ts';
import { type BookTab, bookTabBar, chosenTab, inTab } from './bookTabs.ts';
import { evolutionLinks, newButton, pieceRow } from './catalogue.ts';
import { newDecision } from './decisionEditor.ts';
import { decisionEntry, decisionRow, visibleDecisions } from './decisionEntries.ts';
import { button, element } from './dom.ts';
import { familyBadge, openFamilyEditor } from './familyEditor.ts';
import { type Member, raritySpan, revealControl } from './familyGroups.ts';
import { familyTree } from './familyTree.ts';
import { openGemEditor } from './gemEditor.ts';
import { groupEntry, groupRow, visibleFactions } from './groupEntries.ts';
import { openLookEditor } from './lookEditor.ts';
import { lookEntry, lookRow } from './lookEntries.ts';
import { mountEntry, mountRow, openMountEditor } from './mountEntries.ts';
import { filteredList } from './pieceFilterBar.ts';
import { listedPlaces, placeSections } from './placeCatalogue.ts';
import { regionName } from './placePanels.ts';
import { gemCard, knownMembers, monsterCard, weaponCard } from './playerCatalogue.ts';
import { questEntry, questLists, questTabs } from './questEntries.ts';
import { openWeaponEditor } from './weaponEditor.ts';

export const WIDE_BOOK = '(min-width: 900px)';
const SWIPE_DISTANCE = 60;
const LONG_LEAD = 120;

const CHAPTER_KEYS: Readonly<Record<BookChapter, TextKey>> = {
  quests: 'book_quests',
  groups: 'book_groups',
  decisions: 'book_decisions',
  notes: 'book_notes',
  gems: 'book_gems',
  weapons: 'book_weapons',
  bestiary: 'book_bestiary',
  places: 'book_places',
  looks: 'book_looks',
  mounts: 'book_mounts',
};

const CHAPTER_MARKS: Readonly<Record<BookChapter, string>> = {
  quests: '📜',
  groups: '⚖',
  decisions: '🗳',
  notes: '✉',
  gems: '💎',
  weapons: '⚔',
  bestiary: '🐺',
  places: '📍',
  looks: '✨',
  mounts: '🐴',
};

interface Page extends EntryContent {
  readonly at: BookPage;
}

interface Book extends EntryContext {
  readonly open: (at: BookPage) => void;
}

function chapterName(chapter: BookChapter): string {
  return text(CHAPTER_KEYS[chapter]);
}

function samePage(a: BookPage, b: BookPage): boolean {
  return a.chapter === b.chapter && a.section === b.section && a.entry === b.entry;
}

function hint(key: TextKey): HTMLElement {
  return element('p', 'field__hint', [text(key)]);
}

function familyKind(chapter: BookChapter): FamilyKind {
  return chapter === 'gems' ? 'gem' : 'monster';
}

function members(book: Book, chapter: BookChapter, section: string): Member[] {
  const { root, store, state, isMaster } = book;
  const kind = familyKind(chapter);
  const open = (id: string) => book.open({ chapter, section, entry: id });
  if (kind === 'gem') {
    const gems = Object.values(state.gems)
      .filter((gem) => sectionOf(state, 'gem', gem) === section)
      .sort(byRarity);
    if (!isMaster) {
      return knownMembers(state, 'gem', gems, (id) => gemCard(state, id, () => open(id)), open);
    }
    return gems.map((gem) => {
      const make = () =>
        pieceRow(root, store, state, { kind: 'gem', gem: gem.id }, () => open(gem.id));
      return {
        id: gem.id,
        family: gem.family,
        rarity: gem.rarity,
        links: evolutionLinks(gem),
        row: make(),
        node: make,
      };
    });
  }
  const monsters = Object.values(state.monsters)
    .filter((monster) => sectionOf(state, 'monster', monster) === section)
    .sort(byRarity);
  if (!isMaster) {
    return knownMembers(
      state,
      'monster',
      monsters,
      (id) => {
        const monster = state.monsters[id];
        return monster ? monsterCard(state, monster, () => open(id)) : element('div');
      },
      open,
    );
  }
  return monsters.map((monster) => {
    const make = () => monsterRow(root, store, state, monster, () => open(monster.id));
    return {
      id: monster.id,
      family: monster.family,
      rarity: monster.rarity,
      links: [],
      row: make(),
      node: make,
    };
  });
}

function familyRow(book: Book, chapter: BookChapter, section: string): HTMLElement {
  const family = familiesOf(book.state, familyKind(chapter))[section];
  const list = members(book, chapter, section);
  const name = family?.name ?? text('family_none_group');
  const open = button('family__toggle', name, () => book.open({ chapter, section, entry: null }));
  open.innerHTML = familyBadge(family ?? null);
  const count =
    list.length === 1 ? text('family_count_one') : text('family_count', { value: list.length });
  open.append(
    element('span', 'catalogue__text', [
      element('strong', '', [name]),
      element('small', '', [`${count} · ${raritySpan(list)}`]),
    ]),
  );
  return element('div', 'catalogue__row family__head', [open]);
}

function familyPage(book: Book, at: BookPage, section: string): Page {
  const kind = familyKind(at.chapter);
  const family = familiesOf(book.state, kind)[section];
  return {
    at,
    title: family?.name ?? text('family_none_group'),
    badge: familyBadge(family ?? null),
    actions: () => {
      if (!family || !book.isMaster) {
        return [];
      }
      const edit = button('round-button catalogue__edit', text('edit', { name: family.name }), () =>
        openFamilyEditor(book.root, book.store, kind, family.id),
      );
      edit.textContent = '✎';
      return [edit];
    },
    render: () => {
      const list = members(book, at.chapter, section);
      return [
        ...(family?.description
          ? [
              element(
                'p',
                family.description.length > LONG_LEAD
                  ? 'book__lead book__lead--long'
                  : 'book__lead',
                [family.description],
              ),
            ]
          : []),
        ...(family && book.isMaster
          ? [
              revealControl(family, list, (chosen, upTo) =>
                book.store.dispatch({ type: 'revealFamily', kind, family: chosen.id, upTo }),
              ),
            ]
          : []),
        list.length > 0
          ? familyTree(list.map((member) => ({ ...member, row: member.node() })))
          : hint('family_empty_tree'),
      ];
    },
  };
}

function indexTools(book: Book, chapter: BookChapter): HTMLElement[] {
  const { root, store } = book;
  switch (chapter) {
    case 'gems':
      return [
        newButton(text('new_family'), () => openFamilyEditor(root, store, 'gem')),
        newButton(text('new_gem'), () => openGemEditor(root, store)),
      ];
    case 'weapons':
      return [newButton(text('new_weapon'), () => openWeaponEditor(root, store))];
    case 'bestiary':
      return [
        newButton(text('new_family'), () => openFamilyEditor(root, store, 'monster')),
        newButton(text('new_monster'), () => openMonsterForm(root, store)),
      ];
    case 'places':
    case 'quests':
    case 'groups':
    case 'notes':
      return [];
    case 'decisions':
      return [newButton(text('decision_new'), () => newDecision(root, store))];
    case 'looks':
      return [newButton(text('new_look'), () => openLookEditor(root, store))];
    case 'mounts':
      return [newButton(text('new_mount'), () => openMountEditor(root, store))];
  }
}

function notesBody(state: GameState): HTMLElement[] {
  const notes = state.profile === 'master' ? state.notes : notesFor(state, state.selected);
  if (notes.length === 0) {
    return [hint('notes_none_yet')];
  }
  return [
    element(
      'div',
      'catalogue__list',
      [...notes].reverse().map((note) =>
        element('article', 'master-note', [
          element('p', 'field__hint', [
            text('notes_to', {
              who: note.to.map((id) => characterName(state, id)).join(', '),
            }),
          ]),
          element('p', 'master-note__text', [note.text]),
        ]),
      ),
    ),
  ];
}

function shownGems(book: Book): Gem[] {
  const { state, isMaster } = book;
  return Object.values(state.gems)
    .filter((gem) => isMaster || isRevealed(state, 'gem', gem.id))
    .sort(byRarity);
}

function gemTabs(book: Book): BookTab[] {
  const gems = shownGems(book);
  return GEM_TYPES.map((type) => ({
    id: type,
    label: text(`gem_tab_${type}`),
    count: gems.filter((gem) => gem.type === type).length,
  }));
}

function creatureTabs(state: GameState, sections: readonly BookPage[]): BookTab[] {
  const kinds = sections.map((page) =>
    creatureKindOf(state.monsterFamilies[page.section ?? LOOSE]),
  );
  return CREATURE_KINDS.map((creature) => ({
    id: creature,
    label: text(`creature_${creature}`),
    count: kinds.filter((each) => each === creature).length,
  }));
}

function filteredGems(book: Book, chosen: string, families: () => HTMLElement[]): HTMLElement[] {
  const { root, store, state, isMaster } = book;
  const gems = shownGems(book).filter((gem) => inTab(chosen, gem.type));
  const kinds = FILTER_KINDS.filter((kind) => gems.some((gem) => gem.type === kind));
  const open = (gem: Gem) =>
    book.open({ chapter: 'gems', section: sectionOf(state, 'gem', gem), entry: gem.id });
  return filteredList(
    'book-gems',
    state,
    kinds,
    families,
    (filter) =>
      gems
        .filter((gem) => matchesFilter(gemFacts(gem), filter))
        .map((gem) =>
          isMaster
            ? pieceRow(root, store, state, { kind: 'gem', gem: gem.id }, () => open(gem))
            : gemCard(state, gem.id, () => open(gem)),
        ),
    false,
  );
}

function indexBody(book: Book, chapter: BookChapter, sections: readonly BookPage[]): HTMLElement[] {
  const { root, store, brush, state, isMaster } = book;
  const empty = hint(isMaster ? 'book_empty' : 'player_catalogue_none');
  switch (chapter) {
    case 'gems':
    case 'bestiary': {
      const tabs = chapter === 'gems' ? gemTabs(book) : creatureTabs(state, sections);
      const chosen = chosenTab(brush, chapter, tabs);
      const gems = chapter === 'gems' ? shownGems(book) : [];
      const listed = sections.filter((page) =>
        chapter === 'gems'
          ? gems.some(
              (gem) =>
                inTab(chosen, gem.type) && sectionOf(state, 'gem', gem) === (page.section ?? LOOSE),
            )
          : inTab(chosen, creatureKindOf(state.monsterFamilies[page.section ?? LOOSE])),
      );
      const families = () => [
        listed.length > 0
          ? element(
              'div',
              'catalogue__list',
              listed.map((page) => familyRow(book, chapter, page.section ?? LOOSE)),
            )
          : empty,
      ];
      return [
        ...bookTabBar(brush, chapter, tabs),
        ...(chapter === 'gems' ? filteredGems(book, chosen, families) : families()),
        ...(chapter === 'gems' && isMaster
          ? [
              element('div', 'catalogue__section', [
                element('h3', '', [text('catalogue_devices')]),
              ]),
              element(
                'div',
                'catalogue__list',
                MERGE_COPIES.map((copies) =>
                  pieceRow(root, store, state, { kind: 'device', copies }),
                ),
              ),
            ]
          : []),
      ];
    }
    case 'weapons': {
      const all = sections.flatMap((page) => {
        const weapon = page.entry ? state.weapons[page.entry] : undefined;
        return weapon ? [weapon] : [];
      });
      const open = (id: string) => book.open({ chapter, section: null, entry: id });
      const rows = (shown: readonly Weapon[]) =>
        shown.map((weapon) =>
          isMaster
            ? pieceRow(root, store, state, { kind: 'weapon', weapon: weapon.id }, () =>
                open(weapon.id),
              )
            : weaponCard(state, weapon.id, () => open(weapon.id)),
        );
      if (all.length === 0) {
        return [empty];
      }
      const tabs = DAMAGE_KINDS.map((kind) => ({
        id: kind,
        label: text(`damage_tab_${kind}`),
        count: all.filter((weapon) => damageKind(weapon) === kind).length,
      }));
      const chosen = chosenTab(brush, chapter, tabs);
      const weapons = all.filter((weapon) => inTab(chosen, damageKind(weapon)));
      return [
        ...bookTabBar(brush, chapter, tabs),
        ...filteredList(
          'book-weapons',
          state,
          ['weapon'],
          () => [element('div', 'catalogue__list', rows(weapons))],
          (filter) =>
            rows(weapons.filter((weapon) => matchesFilter(weaponFacts(state, weapon), filter))),
        ),
      ];
    }
    case 'quests': {
      const tabs = questTabs(state);
      const chosen = chosenTab(brush, chapter, tabs);
      const lists = questLists(
        state,
        (quest) => book.open({ chapter, section: null, entry: quest.id }),
        (group) => inTab(chosen, group),
      );
      return [
        ...bookTabBar(brush, chapter, tabs),
        ...(lists.length > 0 ? lists : [hint('quests_none_yet')]),
      ];
    }
    case 'groups': {
      const factions = visibleFactions(state);
      return [
        hint('groups_hint'),
        factions.length > 0
          ? element(
              'div',
              'catalogue__list',
              factions.map((faction) =>
                groupRow(state, faction, () =>
                  book.open({ chapter, section: null, entry: faction }),
                ),
              ),
            )
          : hint('groups_none_yet'),
      ];
    }
    case 'decisions': {
      const decisions = visibleDecisions(state);
      return [
        hint('decisions_hint'),
        decisions.length > 0
          ? element(
              'div',
              'catalogue__list',
              decisions.map((decision) =>
                decisionRow(decision, () =>
                  book.open({ chapter, section: null, entry: decision.id }),
                ),
              ),
            )
          : hint('decisions_none_yet'),
      ];
    }
    case 'notes':
      return notesBody(state);
    case 'places': {
      const places = listedPlaces(state);
      const tabs = REGIONS.map((region) => ({
        id: region,
        label: regionName(region),
        count: places.filter((place) => regionOf(place) === region).length,
      }));
      const chosen = chosenTab(brush, chapter, tabs);
      return [
        ...bookTabBar(brush, chapter, tabs),
        ...placeSections(
          root,
          store,
          brush,
          (place) => book.open({ chapter, section: null, entry: place.id }),
          (region) => inTab(chosen, region),
        ),
      ];
    }
    case 'looks': {
      const all = sections.flatMap((page) => {
        const look = page.entry ? state.looks[page.entry] : undefined;
        return look ? [look] : [];
      });
      const tabs = LOOK_KINDS.map((kind) => ({
        id: kind,
        label: text(`look_tab_${kind}`),
        count: all.filter((look) => look.kind === kind).length,
      }));
      const chosen = chosenTab(brush, chapter, tabs);
      const looks = all.filter((look) => inTab(chosen, look.kind));
      return [
        ...bookTabBar(brush, chapter, tabs),
        looks.length > 0
          ? element(
              'div',
              'catalogue__list',
              looks.map((look) =>
                lookRow(state, look, () => book.open({ chapter, section: null, entry: look.id })),
              ),
            )
          : hint(isMaster ? 'book_empty' : 'looks_none_yet'),
      ];
    }
    case 'mounts': {
      const mounts = sections.flatMap((page) => {
        const mount = page.entry ? state.mounts[page.entry] : undefined;
        return mount ? [mount] : [];
      });
      return [
        mounts.length > 0
          ? element(
              'div',
              'catalogue__list',
              mounts.map((mount) =>
                mountRow(state, mount, () =>
                  book.open({ chapter, section: null, entry: mount.id }),
                ),
              ),
            )
          : hint(isMaster ? 'book_empty' : 'mounts_none_yet'),
      ];
    }
  }
}

function indexPage(book: Book, at: BookPage, outline: readonly BookPage[]): Page {
  const chapter = at.chapter;
  const inside = outline.filter(
    (page) =>
      page.chapter === chapter &&
      (chapter === 'gems' || chapter === 'bestiary'
        ? page.section !== null && page.entry === null
        : page.entry !== null),
  );
  return {
    at,
    title: chapterName(chapter),
    badge: '',
    actions: () => [],
    render: () => [
      ...(book.isMaster
        ? [element('div', 'book__tools', indexTools(book, chapter))]
        : [hint('player_catalogue_hint')]),
      ...indexBody(book, chapter, inside),
    ],
  };
}

function entryPage(book: Book, at: BookPage, entry: string): Page {
  switch (at.chapter) {
    case 'gems':
      return { at, ...gemEntry(book, entry) };
    case 'weapons':
      return { at, ...weaponEntry(book, entry) };
    case 'bestiary':
      return { at, ...monsterEntry(book, entry) };
    case 'places':
      return { at, ...placeEntry(book, entry) };
    case 'looks':
      return { at, ...lookEntry(book, entry) };
    case 'mounts':
      return { at, ...mountEntry(book, entry) };
    case 'quests':
      return { at, ...questEntry(book, entry) };
    case 'groups':
      return { at, ...groupEntry(book, entry) };
    case 'decisions':
      return { at, ...decisionEntry(book, entry) };
    case 'notes':
      return {
        at,
        title: chapterName('notes'),
        badge: '',
        actions: () => [],
        render: () => notesBody(book.state),
      };
  }
}

function pageAt(book: Book, outline: readonly BookPage[], at: BookPage): Page {
  return at.entry !== null
    ? entryPage(book, at, at.entry)
    : at.section !== null
      ? familyPage(book, at, at.section)
      : indexPage(book, at, outline);
}

function pageView(page: Page, number: number): HTMLElement {
  const name = element('h2', 'book__name');
  name.innerHTML = page.badge;
  name.append(page.title);
  const title = element('header', 'book__title', [
    name,
    element('div', 'book__actions', page.actions()),
  ]);
  return element('article', 'book__page', [
    element('small', 'book__running', [
      `${CHAPTER_MARKS[page.at.chapter]} ${chapterName(page.at.chapter)}`,
    ]),
    title,
    ...page.render(),
    element('footer', 'book__folio', [String(number + 1)]),
  ]);
}

function fallback(pages: readonly BookPage[], wanted: BookPage): number {
  const exact = pages.findIndex((page) => samePage(page, wanted));
  if (exact >= 0) {
    return exact;
  }
  const section = pages.findIndex(
    (page) =>
      page.chapter === wanted.chapter && page.section === wanted.section && page.entry === null,
  );
  if (section >= 0) {
    return section;
  }
  return Math.max(
    0,
    pages.findIndex((page) => page.chapter === wanted.chapter),
  );
}

export function renderBook(root: HTMLElement, store: Store, brush: Brush): HTMLElement {
  const state: GameState = store.getState();
  const open = (at: BookPage) => {
    brush.set({ bookPage: at });
    root.scrollTo(0, 0);
  };
  const book: Book = { root, store, brush, state, isMaster: state.profile === 'master', open };
  const pages = bookOutline(state);
  const at = fallback(pages, brush.get().bookPage);
  const wide = window.matchMedia(WIDE_BOOK).matches;
  const step = wide ? 2 : 1;
  const go = (index: number) => {
    const page = pages[Math.min(pages.length - 1, Math.max(0, index))];
    if (page && !samePage(page, brush.get().bookPage)) {
      open(page);
    }
  };
  const current = pages[at]?.chapter;
  const ribbons = BOOK_CHAPTERS.map((chapter) => {
    const ribbon = button(`book__ribbon book__ribbon--${chapter}`, chapterName(chapter), () =>
      open({ chapter, section: null, entry: null }),
    );
    ribbon.replaceChildren(
      element('span', 'book__ribbon-mark', [CHAPTER_MARKS[chapter]]),
      element('span', 'book__ribbon-name', [chapterName(chapter)]),
    );
    ribbon.setAttribute('aria-current', String(chapter === current));
    return ribbon;
  });
  const shown = [at, ...(wide ? [at + 1] : [])].flatMap((index) => {
    const page = pages[index];
    return page ? [pageView(pageAt(book, pages, page), index)] : [];
  });
  const spread = element('div', 'book__spread', shown);
  let pressed: { x: number; y: number } | null = null;
  spread.addEventListener('pointerdown', (event) => {
    pressed = { x: event.clientX, y: event.clientY };
  });
  spread.addEventListener('pointerup', (event) => {
    if (!pressed) {
      return;
    }
    const dx = event.clientX - pressed.x;
    const dy = event.clientY - pressed.y;
    pressed = null;
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 2) {
      go(dx < 0 ? at + step : at - step);
    }
  });
  const previous = button('round-button', text('book_previous'), () => go(at - step));
  previous.textContent = '‹';
  previous.disabled = at === 0;
  const next = button('round-button', text('book_next'), () => go(at + step));
  next.textContent = '›';
  next.disabled = at + step >= pages.length;
  const last = Math.min(pages.length, at + step);
  return element('section', 'book', [
    element('nav', 'book__ribbons', ribbons),
    spread,
    element('div', 'book__turn', [
      previous,
      element('span', 'book__count', [
        text('book_folio', {
          page: step === 2 && last > at + 1 ? `${at + 1}–${last}` : String(at + 1),
          total: pages.length,
        }),
      ]),
      next,
    ]),
  ]);
}
