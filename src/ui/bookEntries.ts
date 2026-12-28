import { text } from '../content/text/texts.ts';
import { durationText } from '../content/text/timeText.ts';
import { freeBankSlot } from '../core/character/masterSlots.ts';
import { characterStats } from '../core/character/stats.ts';
import { STATS } from '../core/gems/gems.ts';
import type { Brush } from '../core/map/brush.ts';
import { personPortrait } from '../core/map/personFace.ts';
import { isRevealed, type RevealKind } from '../core/reveal/reveal.ts';
import { stockOpen } from '../core/shops/shops.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState, Monster } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { type Place, pathSeen } from '../core/world/places.ts';
import { fightMaps, placeCompleted } from '../core/world/progress.ts';
import { openMonsterForm } from './bestiary.ts';
import { gemLink, gemLinks } from './bookLinks.ts';
import { bossFacts } from './bossText.ts';
import { chestState, openChestPanel } from './chestPanel.ts';
import { button, element, textButton } from './dom.ts';
import { miniFace } from './faceBadge.ts';
import { openGemEditor } from './gemEditor.ts';
import { gemIconSvg } from './gemIcon.ts';
import { linkTerms } from './glossary.ts';
import { rowText } from './lootPresenter.ts';
import { openPersonPanel } from './personPanel.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece, skillSummary, statLabel } from './piecePresenter.ts';
import { goToPlace, placeMark, progressNote } from './placeCatalogue.ts';
import { kindName, openPlaceEditor } from './placePanels.ts';
import { newQuest, openQuestEditor } from './questEditor.ts';
import { giverMini, questGiverName } from './questEntries.ts';
import { restButtons } from './restButtons.ts';
import { revealToggle } from './revealToggle.ts';
import { stockName } from './vendorEditor.ts';
import { openVendorPanel } from './vendorPanel.ts';
import { openWeaponEditor } from './weaponEditor.ts';

const LINE_BREAK = '\n';

export interface EntryContent {
  readonly title: string;
  readonly badge: string;
  readonly actions: () => HTMLElement[];
  readonly render: () => HTMLElement[];
}

export interface EntryContext {
  readonly root: HTMLElement;
  readonly store: Store;
  readonly brush: Brush;
  readonly state: GameState;
  readonly isMaster: boolean;
}

function iconBadge(svg: string): string {
  return `<span class="book__icon">${svg}</span>`;
}

function editButton(name: string, onClick: () => void): HTMLButtonElement {
  const edit = button('round-button catalogue__edit', text('edit', { name }), onClick);
  edit.textContent = '✎';
  return edit;
}

function heading(label: string): HTMLElement {
  return element('h3', 'book__heading', [label]);
}

function facts(lines: readonly string[]): HTMLElement {
  return element(
    'ul',
    'book__facts',
    lines.map((line) => element('li', '', linkTerms(line))),
  );
}

function lead(words: string): HTMLElement[] {
  return words ? [element('p', 'book__lead', [words])] : [];
}

function unknownEntry(rarity: number): EntryContent {
  return {
    title: '?',
    badge: '',
    actions: () => [],
    render: () => [
      element('p', 'book__kind', linkTerms(text('rarity', { value: rarity }))),
      element('p', 'field__hint', [text('book_unknown')]),
    ],
  };
}

function revealAction(context: EntryContext, kind: RevealKind, id: string, name: string) {
  return context.isMaster ? [revealToggle(context.store, kind, id, name)] : [];
}

export function gemEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, state, isMaster } = context;
  const gem = state.gems[id];
  const view = describePiece(state, { kind: 'gem', gem: id });
  if (!gem || !view || (!isMaster && !isRevealed(state, 'gem', id))) {
    return unknownEntry(gem?.rarity ?? 0);
  }
  const family = gem.family ? state.gemFamilies[gem.family] : undefined;
  return {
    title: gem.name,
    badge: iconBadge(pieceIcon(view)),
    actions: () => [
      ...(isMaster ? [editButton(gem.name, () => openGemEditor(root, store, id))] : []),
      ...revealAction(context, 'gem', id, gem.name),
    ],
    render: () => [
      element(
        'p',
        'book__kind',
        linkTerms(
          [view.kindLabel, ...(family ? [text('monster_family', { name: family.name })] : [])].join(
            ' · ',
          ),
        ),
      ),
      ...lead(view.description),
      facts(view.details),
      ...(isMaster
        ? [
            element('div', 'book__tools', [
              textButton('text-button', text('book_take'), () =>
                store.dispatch({ type: 'takeNew', piece: { kind: 'gem', gem: id } }),
              ),
            ]),
            ...giveTools(context, { kind: 'gem', gem: id }),
          ]
        : []),
    ],
  };
}

function giveTools(context: EntryContext, piece: NewPiece): HTMLElement[] {
  const { store, state } = context;
  const party = Object.values(state.characters).sort((a, b) => a.name.localeCompare(b.name, 'ca'));
  if (party.length === 0) {
    return [];
  }
  return [
    element('p', 'field__hint', [text('book_give')]),
    element(
      'div',
      'book__tools',
      party.map((character) => {
        const full = freeBankSlot(state, character.id) < 0;
        const give = textButton(
          'text-button text-button--primary',
          text('book_give_to', { name: character.name }),
          () => store.dispatch({ type: 'giveLoot', character: character.id, pieces: [piece] }),
        );
        give.disabled = full;
        if (full) {
          give.title = text('book_give_full', { name: character.name });
        }
        return give;
      }),
    ),
  ];
}

export function weaponEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, state, isMaster } = context;
  const weapon = state.weapons[id];
  const view = describePiece(state, { kind: 'weapon', weapon: id, gems: [] });
  if (!weapon || !view || (!isMaster && !isRevealed(state, 'weapon', id))) {
    return unknownEntry(weapon?.rarity ?? 0);
  }
  return {
    title: weapon.name,
    badge: iconBadge(pieceIcon(view)),
    actions: () => [
      ...(isMaster ? [editButton(weapon.name, () => openWeaponEditor(root, store, id))] : []),
      ...revealAction(context, 'weapon', id, weapon.name),
    ],
    render: () => [
      element('p', 'book__kind', linkTerms(view.kindLabel)),
      facts([...view.details, text('weapon_gem_slots', { value: weapon.gemSlots })]),
      ...(weapon.gems.length > 0
        ? [
            heading(text('weapon_comes_with')),
            element('p', 'book__piece-links', gemLinks(context, weapon.gems, weapon.name)),
          ]
        : []),
      ...(isMaster
        ? [
            element('div', 'book__tools', [
              textButton('text-button', text('book_take'), () =>
                store.dispatch({
                  type: 'takeNew',
                  piece: { kind: 'weapon', weapon: id, gems: weapon.gems },
                }),
              ),
            ]),
            ...giveTools(context, { kind: 'weapon', weapon: id, gems: weapon.gems }),
          ]
        : []),
    ],
  };
}

function statGrid(state: GameState, monster: Monster): HTMLElement {
  const stats = characterStats(state, monster);
  return element(
    'div',
    'book__stats',
    STATS.map((stat) =>
      element('div', 'book__stat', [
        element('strong', '', [String(stats[stat].value)]),
        element('small', '', linkTerms(statLabel(stat))),
      ]),
    ),
  );
}

function skillList(context: EntryContext, monster: Monster): HTMLElement[] {
  const { state } = context;
  const skills = monster.skills.flatMap((piece) => {
    const gem = piece && state.gems[piece.gem];
    const view = piece && describePiece(state, piece);
    return gem && view ? [{ gem, view }] : [];
  });
  return skills.length === 0
    ? []
    : [
        heading(text('book_skills')),
        element(
          'div',
          'book__skills',
          skills.map(({ gem, view }) => {
            const icon = element('span', 'catalogue__icon');
            icon.innerHTML = pieceIcon(view);
            return element('div', 'book__skill', [
              icon,
              element('span', 'catalogue__text', [
                element('strong', '', [gemLink(context, gem.id, monster.name)]),
                ...(gem.description ? [element('small', '', [gem.description])] : []),
                element('small', 'catalogue__detail', linkTerms(skillSummary(gem))),
              ]),
            ]);
          }),
        ),
      ];
}

export function monsterEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, brush, state, isMaster } = context;
  const monster = state.monsters[id];
  if (!monster || (!isMaster && !isRevealed(state, 'monster', id))) {
    return unknownEntry(monster?.rarity ?? 0);
  }
  const core = monster.core && state.gems[monster.core.gem];
  const family = monster.family ? state.monsterFamilies[monster.family] : undefined;
  return {
    title: monster.name,
    badge: core ? iconBadge(gemIconSvg(core.type, core.rarity)) : '',
    actions: () => [
      ...(isMaster ? [editButton(monster.name, () => openMonsterForm(root, store, id))] : []),
      ...revealAction(context, 'monster', id, monster.name),
    ],
    render: () => [
      element(
        'p',
        'book__kind',
        linkTerms(
          [
            text('monster_label', { value: monster.rarity }),
            ...(monster.size > 1 ? [text('monster_size', { value: monster.size })] : []),
            ...(family ? [text('monster_family', { name: family.name })] : []),
          ].join(' · '),
        ),
      ),
      ...lead(family?.description ?? ''),
      heading(text('book_stats')),
      statGrid(state, monster),
      ...skillList(context, monster),
      ...(isMaster && monster.boss
        ? [heading(text('boss_title')), facts(bossFacts(state, monster.boss))]
        : []),
      ...(isMaster
        ? [
            heading(text('loot_title')),
            monster.loot.length > 0
              ? facts(
                  [...monster.loot]
                    .sort((a, b) => a.from - b.from)
                    .map((row) => rowText(state, row)),
                )
              : element('p', 'field__hint', [text('loot_empty')]),
            element('div', 'book__tools', [
              textButton('text-button', text('book_view_sheet'), () => {
                store.dispatch({ type: 'viewMonster', id });
                brush.set({ sheetOpen: true });
              }),
            ]),
          ]
        : []),
    ],
  };
}

function routes(state: GameState, place: Place, isMaster: boolean): string[] {
  return Object.values(state.paths).flatMap((path) => {
    const other = path.from === place.id ? path.to : path.to === place.id ? path.from : null;
    const target = other === null ? undefined : state.places[other];
    return target && (isMaster || pathSeen(state, path))
      ? [text('path_line', { name: target.name, value: durationText(path.minutes) })]
      : [];
  });
}

export function placeEntry(context: EntryContext, id: string): EntryContent {
  const { root, store, brush, state, isMaster } = context;
  const place = state.places[id];
  if (!place || (!isMaster && !place.discovered)) {
    return unknownEntry(0);
  }
  const ways = routes(state, place, isMaster);
  const maps = place.maps.flatMap((map) => {
    const battle = state.maps[map];
    return battle ? [battle] : [];
  });
  const completed = placeCompleted(state, place);
  const chests = maps.flatMap((map) =>
    map.secrets
      .filter((secret) => secret.kind === 'chest')
      .map((chest) =>
        element('div', 'book__vendor', [
          element('div', 'book__vendor-top', [
            element('strong', '', [text('secret_chest')]),
            element('span', 'book__vendor-map', [`${map.name} · ${chestState(map, chest)}`]),
            textButton('text-button', text('vendor_edit'), () =>
              openChestPanel(root, store, map.id, chest.id),
            ),
          ]),
          facts(
            chest.contents.length > 0
              ? chest.contents.map((piece) => stockName(state, piece))
              : [text('chest_empty')],
          ),
        ]),
      ),
  );
  const quests = Object.values(state.quests)
    .filter((quest) => quest.giver !== null && place.maps.includes(quest.giver.map))
    .map((quest) =>
      element('div', 'book__vendor', [
        element('div', 'book__vendor-top', [
          element('strong', '', [quest.name]),
          giverMini(state, quest),
          element('span', 'book__vendor-map', [questGiverName(state, quest)]),
          textButton('text-button', text('vendor_edit'), () =>
            openQuestEditor(root, store, quest.id, place),
          ),
        ]),
      ]),
    );
  const completionButton = () => {
    const marked = state.progress.completedPlaces.includes(place.id);
    const toggle = textButton(
      completed ? 'text-button text-button--primary' : 'text-button',
      text(completed ? 'place_completed' : 'place_mark_completed'),
      () => store.dispatch({ type: 'markPlaceCompleted', place: place.id, completed: !marked }),
    );
    toggle.disabled = completed && !marked;
    return toggle;
  };
  const vendors = maps
    .filter(
      (map) => isMaster || map.explored?.includes('1') || state.progress.wonMaps.includes(map.id),
    )
    .flatMap((map) =>
      map.vendors.map((vendor) =>
        element('div', 'book__vendor', [
          element('div', 'book__vendor-top', [
            element('strong', '', [vendor.name]),
            ...(isMaster ? [element('span', 'book__vendor-map', [map.name])] : []),
            ...(isMaster
              ? [
                  textButton('text-button', text('vendor_edit'), () =>
                    openVendorPanel(root, store, map.id, vendor.id),
                  ),
                ]
              : []),
          ]),
          facts(
            vendor.stock.length > 0
              ? vendor.stock
                  .filter((item) => isMaster || stockOpen(state, item))
                  .map((item) =>
                    text(item.left > 0 ? 'vendor_line' : 'vendor_line_sold_out', {
                      name: stockName(state, item.piece),
                      value: item.price,
                      left: item.left,
                    }),
                  )
              : [text('vendor_empty')],
          ),
        ]),
      ),
    );
  const people = maps.flatMap((map) =>
    map.people.map((person) =>
      element('div', 'book__vendor', [
        element('div', 'book__vendor-top', [
          miniFace(person.name, personPortrait(person)),
          element('strong', '', [person.name]),
          element('span', 'book__vendor-map', [map.name]),
          textButton('text-button', text('vendor_edit'), () =>
            openPersonPanel(root, store, map.id, person.id),
          ),
        ]),
        ...(person.healPrice > 0
          ? [facts([text('person_heals', { value: person.healPrice })])]
          : []),
        ...(person.unfixes ? [facts([text('person_is_jeweller')])] : []),
        ...(person.exchanges ? [facts([text('person_is_banker')])] : []),
        ...((person.challenges?.length ?? 0) > 0
          ? [facts([text('person_runs_arena', { value: person.challenges?.length ?? 0 })])]
          : []),
        ...person.note
          .split(LINE_BREAK)
          .filter(Boolean)
          .map((line) => element('p', 'book__note', [line])),
      ]),
    ),
  );
  return {
    title: place.name,
    badge: `<span class="book__icon book__icon--mark">${placeMark(place.kind)}</span>`,
    actions: () =>
      isMaster
        ? [editButton(place.name, () => openPlaceEditor(root, store, place, place.tile))]
        : [],
    render: () => [
      element('p', 'book__kind', [
        [
          kindName(place.kind),
          ...(isMaster && !place.discovered ? [text('place_hidden')] : []),
          ...progressNote(state, place),
        ].join(' · '),
      ]),
      ...lead(place.description),
      ...(isMaster && place.notes
        ? [
            heading(text('field_notes')),
            ...place.notes.split(LINE_BREAK).map((line) => element('p', 'book__note', [line])),
          ]
        : []),
      ...(ways.length > 0 ? [heading(text('field_paths')), facts(ways)] : []),
      ...(vendors.length > 0 ? [heading(text('field_vendors')), ...vendors] : []),
      ...(isMaster && people.length > 0 ? [heading(text('field_people')), ...people] : []),
      ...(isMaster && people.length > 0
        ? [
            heading(text('book_quests')),
            ...quests,
            element('div', 'book__tools', [
              textButton('text-button', `+ ${text('quest_new')}`, () =>
                newQuest(store, root, place),
              ),
            ]),
          ]
        : []),
      ...(isMaster && chests.length > 0
        ? [
            heading(text('field_chests')),
            ...chests,
            ...(state.spoils.length > 0
              ? [element('p', 'field__hint', [text('chest_spoils_waiting')])]
              : []),
          ]
        : []),
      ...(isMaster && state.journey.shortRests.includes(place.id)
        ? [element('p', 'book__kind', [text('rest_short_done')])]
        : []),
      ...(isMaster && state.journey.place === place.id
        ? [heading(text('rest_heading')), restButtons(store)]
        : []),
      ...(isMaster && maps.length > 0
        ? [
            heading(text('field_place_maps')),
            ...maps.map((map) => {
              const won = state.progress.wonMaps.includes(map.id);
              const ways = map.exits.flatMap((exit) => {
                if (exit.vein) {
                  return [text('exit_line', { name: text('vein_home_name') })];
                }
                const target = exit.to === null ? undefined : state.maps[exit.to];
                return target ? [text('exit_line', { name: target.name })] : [];
              });
              return element('div', 'book__map-row', [
                textButton('text-button', `⚔ ${map.name}`, () =>
                  store.dispatch({ type: 'viewMap', map: map.id }),
                ),
                ...(ways.length > 0
                  ? [element('span', 'book__vendor-map', [ways.join(' · ')])]
                  : []),
                ...(map.foes.length > 0
                  ? [
                      textButton(
                        won ? 'text-button text-button--primary' : 'text-button',
                        text(won ? 'map_won' : 'map_not_won'),
                        () => store.dispatch({ type: 'markMapWon', map: map.id, won: !won }),
                      ),
                    ]
                  : []),
              ]);
            }),
            ...(fightMaps(state, place).length > 0
              ? [element('div', 'book__tools book__tools--start', [completionButton()])]
              : []),
          ]
        : []),
      element('div', 'book__tools', [
        textButton('text-button text-button--primary', text('book_on_map'), () =>
          goToPlace(store, brush, place),
        ),
      ]),
    ],
  };
}
