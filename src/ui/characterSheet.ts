import { text } from '../content/text/texts.ts';
import { healthOf } from '../core/character/health.ts';
import {
  accepts,
  mayTakeOut,
  pieceAt,
  type SlotArea,
  type SlotRef,
} from '../core/character/slots.ts';
import { characterStats } from '../core/character/stats.ts';
import { partyHasDevice } from '../core/gems/devices.ts';
import { STATS } from '../core/gems/gems.ts';
import { MERGE_AREAS, type MergeSpot } from '../core/gems/merging.ts';
import { RESTED_BONUS } from '../core/home/roomStyles.ts';
import { maySwapMounts, ridingMount } from '../core/mounts/mounts.ts';
import type { GrowingArea } from '../core/state/actions.ts';
import { beingOf, characterName } from '../core/state/beings.ts';
import { cartReachable } from '../core/state/cart.ts';
import { coinAccount } from '../core/state/coinExchange.ts';
import type { Character, GameState, Piece } from '../core/state/gameState.ts';
import { marchingOrder } from '../core/state/marching.ts';
import { chestReachable } from '../core/state/partyChest.ts';
import type { Store } from '../core/state/store.ts';
import { veinAnchors } from '../core/world/vein.ts';
import { button, element, textButton } from './dom.ts';
import { linkTerms } from './glossary.ts';
import { mountIcon, mountSummary } from './mountView.ts';
import { pieceIcon } from './pieceIcon.ts';
import { areaLabel, describePiece, skillSummary, statLabel } from './piecePresenter.ts';
import { rarityColor, rarityName } from './rarityColors.ts';
import { enableSlotDrag } from './slotDrag.ts';
import { storeSpotKey } from './storeDrops.ts';
import type { StowPlace } from './stowPicker.ts';

const RING_START_RADIANS = -Math.PI / 2;
const RING_RADIUS_SHARE = 38;
const CROWDED_RING = 8;

type Look = (slot: SlotRef) => void;

function slotButton(
  store: Store,
  look: Look,
  state: GameState,
  slot: SlotRef,
  piece: Piece | null,
  extraClass = '',
): HTMLButtonElement {
  const view = piece && describePiece(state, piece);
  const label = view
    ? `${view.name}, ${view.kindLabel}`
    : text('slot_empty', { area: areaLabel(slot.area) });
  const opens = piece !== null || (state.profile === 'master' && state.hand === null);
  const created = button(`slot slot--${slot.area} ${extraClass}`, label, () =>
    opens ? look(slot) : store.dispatch({ type: 'touchSlot', slot }),
  );
  if (view) {
    created.style.setProperty('--rarity', rarityColor(view.rarity));
    created.innerHTML = pieceIcon(view);
  } else {
    created.classList.add('slot--empty');
  }
  if (state.hand && accepts(state, slot, state.hand)) {
    created.classList.add('slot--takes');
  }
  if (piece && !mayTakeOut(state, slot, piece)) {
    created.classList.add('slot--fixed');
    created.setAttribute('aria-label', text('slot_fixed', { label }));
  }
  created.dataset.slot = `${slot.character}|${slot.area}|${slot.index}|${slot.gemIndex ?? ''}`;
  created.dataset.piece = pieceKey(piece);
  return created;
}

function pieceKey(piece: Piece | null): string {
  if (!piece) {
    return '';
  }
  if (piece.kind === 'gem') {
    return piece.gem;
  }
  return piece.kind === 'weapon' ? piece.weapon : `device${piece.copies}`;
}

function slotControls(store: Store, state: GameState, character: Character, area: GrowingArea) {
  if (state.profile !== 'master') {
    return [];
  }
  const label = areaLabel(area);
  const remove = button('round-button', text('remove_slot', { area: label }), () =>
    store.dispatch({ type: 'removeSlot', character: character.id, area }),
  );
  remove.textContent = '−';
  const add = button('round-button', text('add_slot', { area: label }), () =>
    store.dispatch({ type: 'addSlot', character: character.id, area }),
  );
  add.textContent = '+';
  return [element('div', 'section__tools', [remove, add])];
}

function sectionHeader(title: string, tools: readonly HTMLElement[]): HTMLElement {
  return element('header', 'section__header', [element('h2', 'section__title', [title]), ...tools]);
}

function ref(character: Character, area: SlotArea, index: number, gemIndex?: number): SlotRef {
  return { character: character.id, area, index, gemIndex };
}

function soulSection(
  store: Store,
  look: Look,
  state: GameState,
  character: Character,
): HTMLElement {
  const ring = element('div', 'soul__ring');
  const count = character.passives.length;
  if (count > CROWDED_RING) {
    ring.classList.add('soul__ring--crowded');
  }
  character.passives.forEach((piece, index) => {
    const angle = RING_START_RADIANS + (2 * Math.PI * index) / Math.max(count, 1);
    const slot = slotButton(
      store,
      look,
      state,
      ref(character, 'passives', index),
      piece,
      'slot--ring',
    );
    slot.style.left = `${50 + RING_RADIUS_SHARE * Math.cos(angle)}%`;
    slot.style.top = `${50 + RING_RADIUS_SHARE * Math.sin(angle)}%`;
    ring.append(slot);
  });
  ring.append(
    slotButton(store, look, state, ref(character, 'core', 0), character.core, 'slot--heart'),
  );
  return element('section', 'section soul', [
    sectionHeader(text('area_soul'), slotControls(store, state, character, 'passives')),
    ring,
  ]);
}

function healthTools(store: Store, state: GameState, character: Character): HTMLElement[] {
  if (state.profile !== 'master') {
    return [];
  }
  const tool = (className: string, label: string, shown: string, onClick: () => void) => {
    const created = button(className, label, onClick);
    created.textContent = shown;
    return created;
  };
  return [
    element('div', 'section__tools', [
      tool('round-button', text('health_hurt'), '−', () =>
        store.dispatch({ type: 'hurt', character: character.id, amount: 1 }),
      ),
      tool('round-button', text('health_heal'), '+', () =>
        store.dispatch({ type: 'hurt', character: character.id, amount: -1 }),
      ),
      tool('text-button', text('health_heal_fully'), text('health_heal_fully'), () =>
        store.dispatch({ type: 'healFully', character: character.id }),
      ),
    ]),
  ];
}

function statsSection(
  store: Store,
  state: GameState,
  character: Character,
  withHealth: boolean,
): HTMLElement {
  const stats = characterStats(state, character);
  const health = healthOf(state, character);
  const tiles = STATS.map((stat) => {
    const { value, rarity } = stats[stat];
    const shown =
      stat === 'health' && withHealth
        ? `${health.current}/${value}${character.fed ? ' 🍲' : ''}`
        : `${value}${character.rested === stat ? ' 🛏️' : ''}`;
    const number = element('span', 'stat__value', [shown]);
    number.style.color = rarityColor(rarity);
    const tile = element('div', 'stat', [
      number,
      element('span', 'stat__label', linkTerms(statLabel(stat))),
    ]);
    tile.dataset.stat = `${character.id}|${stat}`;
    tile.dataset.value = String(stat === 'health' && withHealth ? health.current : value);
    if (stat === 'health' && withHealth) {
      const bar = element('span', 'stat__bar');
      bar.style.setProperty(
        '--share',
        String(health.most === 0 ? 0 : health.current / health.most),
      );
      tile.append(bar);
    }
    return tile;
  });
  const out =
    withHealth && health.current === 0 ? [element('p', 'stats__out', [text('health_out')])] : [];
  const rested = character.rested
    ? [
        element('p', 'stats__rested', [
          text('room_rested_now', { stat: statLabel(character.rested), value: RESTED_BONUS }),
        ]),
      ]
    : [];
  return element('section', 'section stats', [
    sectionHeader(text('area_stats'), withHealth ? healthTools(store, state, character) : []),
    element('div', 'stats__grid', tiles),
    ...rested,
    ...out,
  ]);
}

function weaponsSection(
  store: Store,
  look: Look,
  state: GameState,
  character: Character,
): HTMLElement {
  const cards = character.weapons.map((weapon, index) => {
    const main = slotButton(
      store,
      look,
      state,
      ref(character, 'weapons', index),
      weapon,
      'slot--weapon',
    );
    if (!weapon) {
      return element('div', 'weapon weapon--empty', [main]);
    }
    const view = describePiece(state, weapon);
    const gems = weapon.gems.map((gem, gemIndex) =>
      slotButton(
        store,
        look,
        state,
        ref(character, 'weaponGems', index, gemIndex),
        gem,
        'slot--small',
      ),
    );
    return element('div', 'weapon', [
      main,
      element('div', 'weapon__body', [
        rarityName(view?.name ?? '', view?.rarity ?? 0, 'weapon__name'),
        element('span', 'weapon__details', linkTerms(view?.details.slice(0, -2).join(' · ') ?? '')),
        element('div', 'weapon__gems', gems),
      ]),
    ]);
  });
  return element('section', 'section weapons', [
    sectionHeader(text('area_weapons'), slotControls(store, state, character, 'weapons')),
    element('div', 'weapons__list', cards),
  ]);
}

function skillsSection(
  store: Store,
  look: Look,
  state: GameState,
  character: Character,
): HTMLElement {
  const cards = character.skills.map((piece, index) => {
    const main = slotButton(
      store,
      look,
      state,
      ref(character, 'skills', index),
      piece,
      'slot--weapon',
    );
    const gem = piece && state.gems[piece.gem];
    if (!gem) {
      return element('div', 'weapon weapon--empty', [main]);
    }
    return element('div', 'weapon', [
      main,
      element('div', 'weapon__body', [
        rarityName(gem.name, gem.rarity, 'weapon__name'),
        element('span', 'weapon__details', linkTerms(skillSummary(gem))),
      ]),
    ]);
  });
  return element('section', 'section weapons', [
    sectionHeader(text('area_skills'), slotControls(store, state, character, 'skills')),
    element('div', 'weapons__list', cards),
  ]);
}

function mergeButton(state: GameState, onMerge: () => void): HTMLElement[] {
  if (!partyHasDevice(state)) {
    return [];
  }
  const merge = button('text-button text-button--merge', text('merge_open'), () => onMerge());
  merge.textContent = text('merge');
  return [merge];
}

function bankSection(
  store: Store,
  look: Look,
  state: GameState,
  character: Character,
): HTMLElement {
  const slots = character.bank.map((piece, index) =>
    slotButton(store, look, state, ref(character, 'bank', index), piece, 'slot--bank'),
  );
  return element('section', 'section bank', [
    sectionHeader(text('area_bank'), slotControls(store, state, character, 'bank')),
    element('div', 'bank__grid', slots),
  ]);
}

function cartPart(
  store: Store,
  state: GameState,
  character: Character,
  pickStow: (place: StowPlace) => void,
): HTMLElement[] {
  const cart = state.cart;
  if (!cart) {
    return [];
  }
  const reachable = cartReachable(state);
  const slots = cart.map((piece, index) => {
    const view = piece && describePiece(state, piece);
    const slot = button(
      `slot slot--bank${view ? '' : ' slot--empty'}`,
      view
        ? `${view.name} · ${text('cart_take')}`
        : text('slot_empty', { area: text('cart_title') }),
      () =>
        view
          ? store.dispatch({ type: 'takeFromCart', character: character.id, index })
          : pickStow('cart'),
    );
    if (view) {
      slot.innerHTML = pieceIcon(view);
      slot.style.setProperty('--rarity', rarityColor(view.rarity));
    }
    slot.disabled = !reachable;
    if (reachable) {
      slot.dataset.store = storeSpotKey({ store: 'cart', slot: index, character: character.id });
      slot.dataset.piece = view ? 'cart' : '';
    }
    return slot;
  });
  const riding = ridingMount(state);
  return [
    element('h3', 'artefacts__cart-title', [
      ...(riding
        ? [mountIcon(riding.mount.icon), ` ${riding.mount.name}`]
        : [`📦 ${text('cart_title')}`]),
    ]),
    ...(riding ? [element('p', 'field__hint', [mountSummary(riding.mount, riding.tier)])] : []),
    element('p', 'field__hint', [text(reachable ? 'stow_hint' : 'cart_far')]),
    element('div', 'bank__grid', slots),
    ...stablePart(store, state),
  ];
}

function foodBagPart(store: Store, state: GameState, character: Character): HTMLElement[] {
  const slots = state.foodBag.map((piece, index) => {
    const view = piece && describePiece(state, piece);
    const slot = button(
      `slot slot--bank${view ? '' : ' slot--empty'}`,
      view ? `${view.name} · ${text('food_eat')}` : text('slot_empty', { area: text('food_bag') }),
      () => {
        if (view) {
          store.dispatch({ type: 'eatFood', character: character.id, slot: index });
        }
      },
    );
    if (view) {
      slot.innerHTML = pieceIcon(view);
      slot.style.setProperty('--rarity', rarityColor(view.rarity));
    }
    return slot;
  });
  return [
    element('h3', 'artefacts__cart-title', [`🍞 ${text('food_bag')}`]),
    element('p', 'field__hint', [text('food_bag_hint')]),
    element('div', 'bank__grid', slots),
  ];
}

function stablePart(store: Store, state: GameState): HTMLElement[] {
  if (!maySwapMounts(state)) {
    return [];
  }
  const others = Object.entries(state.stable.owned).flatMap(([id, owned]) => {
    const mount = state.mounts[id];
    return mount && id !== state.stable.riding ? [{ mount, tier: owned.tier }] : [];
  });
  return [
    element('h3', 'artefacts__cart-title', [text('stable_title')]),
    ...others.map(({ mount, tier }) =>
      element('div', 'campaigns__player', [
        element('span', 'campaigns__player-name', [
          mountIcon(mount.icon),
          ` ${mount.name} · ${mountSummary(mount, tier)}`,
        ]),
        textButton('text-button', text('stable_ride'), () =>
          store.dispatch({ type: 'rideMount', mount: mount.id }),
        ),
      ]),
    ),
    element('p', 'field__hint', [text('stable_hint')]),
  ];
}

function chestPart(
  store: Store,
  state: GameState,
  character: Character,
  pickStow: (place: StowPlace) => void,
): HTMLElement[] {
  const reachable = chestReachable(state);
  if (!reachable && veinAnchors(state).length === 0 && state.chest.every((piece) => !piece)) {
    return [];
  }
  const slots = state.chest.map((piece, index) => {
    const view = piece && describePiece(state, piece);
    const slot = button(
      `slot slot--bank${view ? '' : ' slot--empty'}`,
      view
        ? `${view.name} · ${text('chest_take')}`
        : text('slot_empty', { area: text('chest_title') }),
      () =>
        view
          ? store.dispatch({ type: 'takeFromChest', character: character.id, index })
          : pickStow('chest'),
    );
    if (view) {
      slot.innerHTML = pieceIcon(view);
      slot.style.setProperty('--rarity', rarityColor(view.rarity));
    }
    slot.disabled = !reachable;
    if (reachable) {
      slot.dataset.store = storeSpotKey({ store: 'chest', slot: index, character: character.id });
      slot.dataset.piece = view ? 'chest' : '';
    }
    return slot;
  });
  return [
    element('h3', 'artefacts__cart-title', [`🧰 ${text('chest_title')}`]),
    element('p', 'field__hint', [text(reachable ? 'stow_hint' : 'chest_far')]),
    element('div', 'bank__grid', slots),
  ];
}

function marchingSection(store: Store, state: GameState): HTMLElement[] {
  const ids = Object.values(state.characters)
    .filter((each) => !each.creating)
    .map((each) => each.id);
  if (ids.length < 2) {
    return [];
  }
  const order = marchingOrder(state, ids);
  const move = (character: string, by: -1 | 1, label: string, mark: string, off: boolean) => {
    const press = button('round-button', label, () =>
      store.dispatch({ type: 'moveInMarch', character, by }),
    );
    press.textContent = mark;
    press.disabled = off;
    return press;
  };
  return [
    element('section', 'section marching', [
      sectionHeader(text('marching_title'), []),
      element('p', 'field__hint', [text('marching_hint')]),
      element(
        'ol',
        'marching__list',
        order.map((id, at) => {
          const name = characterName(state, id);
          return element('li', 'marching__row', [
            element('span', 'marching__name', [name]),
            move(id, -1, text('marching_up', { name }), '↑', at === 0),
            move(id, 1, text('marching_down', { name }), '↓', at === order.length - 1),
          ]);
        }),
      ),
    ]),
  ];
}

function artefactsSection(
  store: Store,
  character: Character,
  state: GameState,
  onMerge: () => void,
  showDevice: (copies: number) => void,
  pickStow: (place: StowPlace) => void,
): HTMLElement {
  const devices = state.devices.flatMap((copies) => {
    const view = describePiece(state, { kind: 'device', copies });
    if (!view) {
      return [];
    }
    const device = button('artefact', view.name, () => showDevice(copies));
    device.style.setProperty('--rarity', rarityColor(view.rarity));
    device.innerHTML = pieceIcon(view);
    device.append(element('span', 'artefact__label', [view.name]));
    return [device];
  });
  return element('section', 'section artefacts', [
    sectionHeader(text('area_artefacts'), [
      element('div', 'section__tools', mergeButton(state, onMerge)),
    ]),
    devices.length > 0 || state.cart || chestReachable(state) || veinAnchors(state).length > 0
      ? element('div', 'artefacts__list', devices)
      : element('p', 'field__hint', [text('artefacts_none')]),
    ...cartPart(store, state, character, pickStow),
    ...(coinAccount(state) > 0
      ? [
          element('p', 'artefacts__account', [
            text('exchange_account_sheet', { value: coinAccount(state) }),
          ]),
        ]
      : []),
    ...foodBagPart(store, state, character),
    ...chestPart(store, state, character, pickStow),
  ]);
}

export function renderCharacterSheet(
  store: Store,
  state: GameState,
  character: Character,
  onMerge: (chosen?: readonly MergeSpot[]) => void,
  look: Look,
  withBank = true,
  showDevice: (copies: number) => void = () => {},
  pickStow: (place: StowPlace) => void = () => {},
): HTMLElement {
  const columns = element('div', 'sheet__columns', [
    element('div', 'sheet__column', [
      soulSection(store, look, state, character),
      statsSection(store, state, character, withBank),
    ]),
    element('div', 'sheet__column', [
      character.id in state.monsters
        ? skillsSection(store, look, state, character)
        : weaponsSection(store, look, state, character),
      ...(withBank
        ? [
            bankSection(store, look, state, character),
            artefactsSection(store, character, state, () => onMerge(), showDevice, pickStow),
            ...marchingSection(store, state),
          ]
        : []),
    ]),
  ]);
  enableSlotDrag(columns, store, (from, to) => {
    const now = store.getState();
    const mergeable =
      MERGE_AREAS.includes(from.area) &&
      MERGE_AREAS.includes(to.area) &&
      from.character === to.character;
    const there = beingOf(now, from.character);
    const dragged = there && pieceAt(there, from);
    const target = there && pieceAt(there, to);
    if (!mergeable || !partyHasDevice(now) || !dragged || !target) {
      return false;
    }
    if (pieceKey(dragged) !== pieceKey(target) || dragged.kind === 'device') {
      return false;
    }
    const { character: _, ...into } = to;
    const { character: __, ...out } = from;
    onMerge([into, out]);
    return true;
  });
  return columns;
}
