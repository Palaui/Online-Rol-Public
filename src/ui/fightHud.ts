import { text } from '../content/text/texts.ts';
import { hourText } from '../content/text/timeText.ts';
import type { Weaponry } from '../core/fight/attackChoices.ts';
import {
  beingOfFighter,
  combatRound,
  currentFighter,
  type Fight,
  type Fighter,
  fighterHealth,
  fighterInitials,
  fightResult,
  isDown,
  isStunned,
  WAITING_FOR_INITIATIVE,
} from '../core/fight/fight.ts';
import { partySees } from '../core/fight/partySight.ts';
import { fighterStates, STATE_ICONS } from '../core/fight/states.ts';
import { foeInView, movementLeft } from '../core/fight/stride.ts';
import { wardrobeBeside } from '../core/home/bedrooms.ts';
import { homeLevel } from '../core/home/homeLevels.ts';
import { maySleepAtHome } from '../core/home/homeSleep.ts';
import { stationHere, WORK_ROOMS } from '../core/home/works.ts';
import type { Brush } from '../core/map/brush.ts';
import { combatPutOff } from '../core/master/recommendations.ts';
import { canUndoStep } from '../core/state/fightSteps.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import { actsFor, directs } from '../core/state/playMode.ts';
import { actingFighter, fightsOn, peaceful, roamer, roamers, roams } from '../core/state/roam.ts';
import type { Store } from '../core/state/store.ts';
import { WAKE_HOUR } from '../core/world/innSleep.ts';
import { isNight } from '../core/world/sun.ts';
import { twoDigits } from '../core/world/travelTime.ts';
import { inVeinHome } from '../core/world/vein.ts';
import { actionBar } from './actionBar.ts';
import { openBedroom } from './bedroomPanel.ts';
import { openDicePanel } from './dicePanel.ts';
import { element, textButton } from './dom.ts';
import { endTurn, machinePlaysFoe, playBotTurn, rollInitiative } from './fightActions.ts';
import { openFightLoot } from './fightLoot.ts';
import { openGarden } from './gardenPanel.ts';
import { openHomeBook, ROOM_ICONS } from './homeBook.ts';
import { openJewellery } from './jewelleryPanel.ts';
import { tokenOf } from './lookPanel.ts';
import { restOptions } from './restButtons.ts';
import { menuItem, openSheet } from './sheetMenu.ts';
import { openWorkTable } from './workTable.ts';

export function attackHint(weaponry: Weaponry | undefined): string {
  const effect = weaponry?.skill.effect;
  if (effect === 'charge') {
    return text('fight_hint_effect_charge');
  }
  if (effect === 'heal') {
    return text('fight_hint_effect_heal');
  }
  return effect === 'dash' || effect === 'jump' || effect === 'teleport'
    ? text(`fight_hint_effect_${effect}`)
    : text('fight_hint_context');
}

function lookAt(store: Store, brush: Brush, fight: Fight, fighter: Fighter): void {
  const state = store.getState();
  if (state.profile === 'master' && state.viewingMap !== fight.map) {
    store.dispatch({ type: 'viewMap', map: fight.map });
  }
  brush.set({ focus: { fighter: fighter.id, count: brush.get().focus.count + 1 } });
}

function surpriseMark(): HTMLElement {
  const mark = element('span', 'fight-chip__surprise', ['⚡']);
  mark.title = text('fight_surprise_round');
  return mark;
}

function turnOrder(store: Store, brush: Brush, fight: Fight): HTMLElement {
  const surprised = fight.surpriseRound === fight.round;
  const firstFoe = fight.order.findIndex(
    (id) => fight.fighters.find((each) => each.id === id)?.side === 'foes',
  );
  return element(
    'div',
    'fight-hud__order',
    fight.order.flatMap((id, index) => {
      const mark = surprised && index === firstFoe && index > 0 ? [surpriseMark()] : [];
      return [...mark, chipOf(store, brush, fight, id, index)];
    }),
  );
}

function chipOf(store: Store, brush: Brush, fight: Fight, id: string, index: number): HTMLElement {
  const state = store.getState();
  const fighter = fight.fighters.find((each) => each.id === id);
  if (!fighter) {
    return element('span');
  }
  const classes = [
    'fight-chip',
    `fight-chip--${fighter.side}`,
    index === fight.turn ? 'fight-chip--current' : '',
    isDown(state, fighter) ? 'fight-chip--down' : '',
  ];
  const known = state.profile === 'master' || partySees(state, fight, fighter);
  const chip = element('button', classes.join(' '), [
    element('span', 'fight-chip__initiative', [known ? String(fighter.initiative) : '?']),
    known ? (index === fight.turn ? fighter.name : fighterInitials(fighter.name)) : '?',
    ...(fighter.side === 'party' ? [healthBar(state, fighter, 'fight-chip__health')] : []),
  ]);
  chip.setAttribute('type', 'button');
  chip.title = known
    ? text('fight_chip_title', { name: fighter.name, value: fighter.initiative })
    : text('fight_chip_unseen');
  if (known) {
    chip.addEventListener('click', () => lookAt(store, brush, fight, fighter));
  } else {
    chip.disabled = true;
  }
  return chip;
}

function partyChips(store: Store, brush: Brush, fight: Fight): HTMLElement {
  const state = store.getState();
  return element(
    'div',
    'fight-hud__order',
    fight.fighters
      .filter((fighter) => fighter.side === 'party')
      .map((fighter) => {
        const leading =
          roams(state, fight) && roamer(state, fight, brush.get().roamLeader)?.id === fighter.id;
        const classes = [
          'fight-chip',
          'fight-chip--party',
          'fight-chip--face',
          leading ? 'fight-chip--current' : '',
          isDown(state, fighter) ? 'fight-chip--down' : '',
        ];
        const face = element('span', 'fight-chip__face');
        face.innerHTML =
          fighter.source.kind === 'character'
            ? tokenOf(state, { kind: 'character', id: fighter.source.id })
            : fighterInitials(fighter.name);
        const chip = element('button', classes.join(' '), [
          face,
          healthBar(state, fighter, 'fight-chip__health'),
        ]);
        chip.setAttribute('type', 'button');
        chip.title = text('fight_chip_look', { name: fighter.name });
        chip.setAttribute('aria-label', fighter.name);
        chip.addEventListener('click', () => {
          if (roams(state, fight) && roamers(state, fight).some((each) => each.id === fighter.id)) {
            brush.set({ roamLeader: fighter.id });
          }
          lookAt(store, brush, fight, fighter);
        });
        return chip;
      }),
  );
}

const LOW_HEALTH_SHARE = 0.34;

interface FightView {
  readonly strip: HTMLElement;
  readonly dock: readonly HTMLElement[];
  readonly panel: HTMLElement;
}

function healthBar(state: GameState, fighter: Fighter, className: string): HTMLElement {
  const health = fighterHealth(state, fighter);
  const share = health.most === 0 ? 0 : health.current / health.most;
  const fill = element('span', `${className}-fill`);
  fill.style.width = `${Math.round(share * 100)}%`;
  fill.classList.toggle(`${className}-fill--low`, share <= LOW_HEALTH_SHARE);
  return element('span', className, [fill]);
}

export interface PartyRow {
  readonly fighter: Fighter;
  readonly character: Character | undefined;
  readonly player: string;
  readonly states: string;
  readonly health: string;
  readonly current: boolean;
  readonly down: boolean;
}

export function partyRows(state: GameState, fight: Fight, leader: string | null): PartyRow[] {
  const acting = fight.exploring
    ? roamer(state, fight, leader)
    : fight.turn === WAITING_FOR_INITIATIVE
      ? undefined
      : currentFighter(fight);
  return fight.fighters
    .filter((fighter) => fighter.side === 'party')
    .map((fighter) => {
      const character =
        fighter.source.kind === 'character' ? state.characters[fighter.source.id] : undefined;
      const health = fighterHealth(state, fighter);
      return {
        fighter,
        character,
        player: character?.player ?? '',
        states: fighterStates(fight, fighter)
          .map((each) => STATE_ICONS[each])
          .join(''),
        health: `${health.current}/${health.most}`,
        current: acting?.id === fighter.id,
        down: isDown(state, fighter),
      };
    });
}

function partyPanel(store: Store, brush: Brush, fight: Fight): HTMLElement {
  const state = store.getState();
  const rows = partyRows(state, fight, brush.get().roamLeader).map((each) => {
    const { fighter, character } = each;
    const face = element('span', 'party-panel__face');
    face.innerHTML = character
      ? tokenOf(state, { kind: 'character', id: character.id })
      : fighterInitials(fighter.name);
    const row = element(
      'button',
      [
        'party-panel__row',
        each.current ? 'party-panel__row--current' : '',
        each.down ? 'party-panel__row--down' : '',
      ].join(' '),
      [
        face,
        element('span', 'party-panel__text', [
          element('strong', '', [fighter.name]),
          element('small', 'party-panel__player', [
            [each.player, each.states].filter((part) => part).join(' · ') || ' ',
          ]),
          healthBar(state, fighter, 'party-panel__health'),
        ]),
        element('span', 'party-panel__numbers', [each.health]),
      ],
    );
    row.setAttribute('type', 'button');
    row.title = text('fight_chip_look', { name: fighter.name });
    row.addEventListener('click', () => {
      if (roams(state, fight) && roamers(state, fight).some((one) => one.id === fighter.id)) {
        brush.set({ roamLeader: fighter.id });
      }
      lookAt(store, brush, fight, fighter);
    });
    return row;
  });
  return element('aside', 'party-panel', [
    element('h2', 'party-panel__title', [text('party_panel_title')]),
    ...rows,
  ]);
}

function openFightMenu(root: HTMLElement, store: Store, brush: Brush, fight: Fight): void {
  const state = store.getState();
  const isMaster = state.profile === 'master';
  const tools = brush.get();
  const items: HTMLElement[] = [];
  let close = () => {};
  const pick = (run: () => void) => () => {
    close();
    run();
  };
  if (directs(state) && fight.exploring) {
    const end = menuItem(
      text('explore_end'),
      () => {
        if (end.dataset.sure === 'yes') {
          close();
          store.dispatch({ type: 'endFight', pieces: [], rolls: [] });
          return;
        }
        end.dataset.sure = 'yes';
        end.textContent = text('explore_end_sure');
      },
      'fight-menu__item--danger',
    );
    items.push(
      ...(fightsOn(state, fight.map)
        ? [
            menuItem(
              text('explore_begin_combat'),
              pick(() => store.dispatch({ type: 'beginCombat' })),
            ),
          ]
        : []),
      end,
    );
  }
  if (directs(state) && fight.exploring) {
    const rests = restOptions(store);
    for (const option of rests.options) {
      const item = menuItem(option.label, pick(option.run));
      item.disabled = option.blocked;
      items.push(item);
    }
    if (rests.note) {
      items.push(element('p', 'field__hint', [rests.note]));
    }
  }
  if (directs(state) && !fight.exploring) {
    items.push(
      menuItem(
        `${tools.autoFoes ? '☑' : '☐'} ${text('fight_auto_foes')}`,
        pick(() => brush.set({ autoFoes: !tools.autoFoes })),
      ),
    );
    if (fight.turn !== WAITING_FOR_INITIATIVE) {
      items.push(
        menuItem(
          text('fight_bot_play'),
          pick(() => playBotTurn(store, brush)),
        ),
      );
    }
  }
  if (isMaster) {
    for (const mode of ['place', 'reveal'] as const) {
      items.push(
        menuItem(
          text(`fight_mode_${mode}`),
          pick(() =>
            brush.set({ fightMode: tools.fightMode === mode ? 'move' : mode, placing: null }),
          ),
          tools.fightMode === mode ? 'fight-menu__item--on' : '',
        ),
      );
    }
    if (!fight.exploring) {
      items.push(
        menuItem(
          text('fight_end'),
          pick(() => openFightLoot(root, store)),
          'fight-menu__item--danger',
        ),
      );
    }
  }
  const acting = inVeinHome(state) ? actingFighter(state, fight, tools.roamLeader) : undefined;
  const builder = acting?.source.kind === 'character' ? acting.source : null;
  if (builder) {
    items.push(
      menuItem(
        text('home_open'),
        pick(() => openHomeBook(root, store, builder.id)),
      ),
    );
  }
  if (builder && maySleepAtHome(state, builder.id)) {
    items.push(
      menuItem(
        text('home_sleep', { hour: twoDigits(WAKE_HOUR) }),
        pick(() => store.dispatch({ type: 'sleepAtHome', character: builder.id })),
      ),
    );
  }
  const wardrobe = builder ? wardrobeBeside(state, builder.id) : null;
  if (wardrobe !== null) {
    items.push(
      menuItem(
        text('room_open'),
        pick(() => openBedroom(root, store, wardrobe)),
      ),
    );
  }
  if (builder && homeLevel(state, 'garden') > 0 && stationHere(state, builder.id, 'garden')) {
    items.push(
      menuItem(
        text('garden_open'),
        pick(() => openGarden(root, store, builder.id)),
      ),
    );
  }
  if (builder && homeLevel(state, 'jewellery') > 0 && stationHere(state, builder.id, 'jewellery')) {
    items.push(
      menuItem(
        text('jewellery_open'),
        pick(() => openJewellery(root, store, builder.id)),
      ),
    );
  }
  for (const room of WORK_ROOMS.filter((each) => each !== 'jewellery')) {
    if (builder && homeLevel(state, room) > 0 && stationHere(state, builder.id, room)) {
      items.push(
        menuItem(
          `${ROOM_ICONS[room]} ${text(`work_title_${room}`)}`,
          pick(() => openWorkTable(root, store, builder.id, room)),
        ),
      );
    }
  }
  items.push(
    menuItem(
      `🎲 ${text('dice_open')}`,
      pick(() => openDicePanel(root, store)),
    ),
  );
  if (document.fullscreenEnabled) {
    const full = document.fullscreenElement !== null;
    items.push(
      menuItem(
        text(full ? 'fight_fullscreen_leave' : 'fight_fullscreen'),
        pick(() => {
          void (
            full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
          ).catch(() => {});
        }),
      ),
    );
  }
  close = openSheet(root, text('fight_menu'), [element('div', 'fight-menu', items)]);
}

function actionsFor(
  state: GameState,
  brush: Brush,
  fight: Fight,
  fighter: Fighter,
  being: Character,
): HTMLElement[] {
  if (fighter.acted) {
    return [element('span', 'fight-dock__note', [text('fight_acted_short')])];
  }
  const bar = actionBar(state, brush, fight, fighter, being);
  return bar ? [bar] : [];
}

function endTurnButton(store: Store, brush: Brush): HTMLElement {
  return textButton(
    'text-button text-button--primary fight-dock__end',
    text('fight_end_turn'),
    () => {
      brush.set({ fightMode: 'move', placing: null });
      endTurn(store);
    },
  );
}

function dockFor(root: HTMLElement, store: Store, brush: Brush, fight: Fight): HTMLElement[] {
  const state = store.getState();
  const isMaster = state.profile === 'master';
  const directing = directs(state);
  const result = fightResult(state, fight);
  if (result) {
    return isMaster
      ? [
          textButton('text-button text-button--primary', text('fight_end'), () =>
            openFightLoot(root, store),
          ),
        ]
      : [];
  }
  if (roams(state, fight)) {
    const leader = roamer(state, fight, brush.get().roamLeader);
    const leaderBeing = leader && beingOfFighter(state, leader);
    const begin =
      directing && combatPutOff(state)
        ? [
            textButton('text-button text-button--primary', text('explore_begin_combat'), () =>
              store.dispatch({ type: 'beginCombat' }),
            ),
          ]
        : [];
    return [
      ...begin,
      ...(leader && leaderBeing && !peaceful(state, fight)
        ? actionsFor(state, brush, fight, leader, leaderBeing)
        : []),
    ];
  }
  if (fight.turn === WAITING_FOR_INITIATIVE) {
    return directing && state.playMode !== 'videogame'
      ? [
          textButton('text-button text-button--primary', text('fight_roll_initiative'), () =>
            rollInitiative(store, fight),
          ),
        ]
      : [];
  }
  const current = currentFighter(fight);
  const being = current && beingOfFighter(state, current);
  const tools = brush.get();
  if (
    !current ||
    !being ||
    !actsFor(state, fight, current) ||
    machinePlaysFoe(state, current, store.seat !== undefined, tools.autoFoes)
  ) {
    return [];
  }
  if (isMaster && (tools.fightMode === 'place' || tools.fightMode === 'reveal')) {
    return [
      textButton('fight-dock__weapon', text('fight_mode_back'), () =>
        brush.set({ fightMode: 'move', placing: null }),
      ),
    ];
  }
  if (isStunned(fight, current)) {
    return [
      element('span', 'fight-dock__note', [text('fight_stunned', { name: current.name })]),
      endTurnButton(store, brush),
    ];
  }
  const bot =
    directing && current.side === 'foes' && !tools.autoFoes
      ? [textButton('fight-dock__weapon', text('fight_bot_play'), () => playBotTurn(store, brush))]
      : [];
  const undo = canUndoStep(fight, current.id)
    ? [
        textButton('fight-dock__weapon', text('fight_undo_step'), () =>
          store.dispatch({ type: 'undoStep', fighter: current.id }),
        ),
      ]
    : [];
  return [
    ...bot,
    ...actionsFor(state, brush, fight, current, being),
    ...undo,
    endTurnButton(store, brush),
  ];
}

function stripStatus(state: GameState, brush: Brush, fight: Fight): string {
  const result = fightResult(state, fight);
  if (result) {
    return text(`fight_${result}`);
  }
  if (roams(state, fight)) {
    const leader = roamer(state, fight, brush.get().roamLeader);
    const pace = foeInView(state, fight) ? ` · ${text('explore_wary')}` : '';
    const how = window.matchMedia('(pointer: coarse)').matches
      ? 'roam_status_touch'
      : 'roam_status_keys';
    return leader ? `${text(how, { name: leader.name })}${pace}` : text('roam_watch');
  }
  if (fight.turn === WAITING_FOR_INITIATIVE) {
    return text(directs(state) ? 'fight_waiting' : 'fight_wait_master');
  }
  const current = currentFighter(fight);
  const being = current && beingOfFighter(state, current);
  if (!current || !being) {
    return '';
  }
  const tools = brush.get();
  if (state.profile === 'master' && (tools.fightMode === 'place' || tools.fightMode === 'reveal')) {
    return text(`fight_hint_${tools.fightMode}`);
  }
  const health = fighterHealth(state, current);
  const left = movementLeft(state, current);
  const pace = fight.exploring && foeInView(state, fight) ? ` · ${text('explore_wary')}` : '';
  const states = fighterStates(fight, current)
    .map((each) => ` · ${STATE_ICONS[each]} ${text(`state_${each}`)}`)
    .join('');
  return `${current.name} · ❤ ${health.current}/${health.most} · 👣 ${left.toFixed(1).replace('.0', '')}${states}${pace}`;
}

export function renderFightHud(
  root: HTMLElement,
  store: Store,
  brush: Brush,
  fight: Fight,
): FightView {
  const state = store.getState();
  const menu = textButton('round-button fight-strip__menu', text('fight_menu'), () =>
    openFightMenu(root, store, brush, fight),
  );
  menu.textContent = '⋯';
  const strip = element('div', 'map-toolbar fight-strip', [
    element('div', 'fight-strip__row', [
      element('strong', 'fight-strip__title', [
        roams(state, fight) && peaceful(state, fight)
          ? text('roam_title')
          : fight.exploring
            ? text('explore_title')
            : text('fight_round', { value: combatRound(fight) }),
      ]),
      fight.exploring ? partyChips(store, brush, fight) : turnOrder(store, brush, fight),
      ...(fight.exploring
        ? [
            element('span', 'fight-strip__clock', [
              `${isNight(state.journey.time) ? '🌙' : '☀'} ${hourText(state.journey.time)}`,
            ]),
          ]
        : []),
      menu,
    ]),
    element('p', 'fight-strip__status', [stripStatus(state, brush, fight)]),
  ]);
  return {
    strip,
    dock: dockFor(root, store, brush, fight),
    panel: partyPanel(store, brush, fight),
  };
}
