import { text } from '../content/text/texts.ts';
import { charactersToBuild } from '../core/character/creation.ts';
import type { Brush } from '../core/map/brush.ts';
import { TEXT_SCALES } from '../core/map/brush.ts';
import { ZOOM_STEP, type ZoomPad } from '../core/map/zoomPad.ts';
import { stagedScene } from '../core/scenes/scenes.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { worldShown } from '../core/world/worldView.ts';
import { openMonsterForm } from './bestiary.ts';
import { renderBook, WIDE_BOOK } from './book.ts';
import { createCampaignsPage } from './campaignsPage.ts';
import { renderCharacterSheet } from './characterSheet.ts';
import { renderDecisionCards } from './decisionEntries.ts';
import { openDicePanel } from './dicePanel.ts';
import { button, element, textButton } from './dom.ts';
import { renderFightHud } from './fightHud.ts';
import { renderFirstHint } from './firstHints.ts';
import { foundWaiting, renderFoundSection } from './foundSection.ts';
import { gameLogButton } from './gameLogPanel.ts';
import { renderHandBar } from './handBar.ts';
import { renderLeaveVote } from './leaveCard.ts';
import { renderLesson } from './lessonCard.ts';
import { tokenButton } from './lookPanel.ts';
import { openLootEditor } from './lootEditor.ts';
import { openLootRoll } from './lootRoll.ts';
import { renderLootSection } from './lootSection.ts';
import { renderMapsPage } from './maps.ts';
import { renderMapToolbar } from './mapToolbar.ts';
import { renderMasterScreen } from './masterScreen.ts';
import { renderMasterTools } from './masterTools.ts';
import { openDeviceCard, openMergePanel } from './mergePanel.ts';
import { baseTab, goToMapView, goToTab, renderMapSwitch, renderTabBar } from './navigation.ts';
import { renderNextQuest } from './nextQuest.ts';
import { openParty } from './party.ts';
import { photoButton } from './photoMode.ts';
import { openPieceCard } from './pieceCard.ts';
import { mapShower, renderArrival } from './placeEntries.ts';
import { watchRankUps } from './rankUp.ts';
import { rarityColor } from './rarityColors.ts';
import { renderRollCards } from './requestCards.ts';
import { renderRewards } from './rewardPanel.ts';
import { renderWaylaid } from './roadCards.ts';
import { renderRouteStop, renderTravelProposal, tripCardShown } from './routeCards.ts';
import { autoButton, watchSceneAuto } from './sceneAuto.ts';
import { renderScene } from './sceneCard.ts';
import { watchSceneKeys } from './sceneKeys.ts';
import { previewStore } from './scenePreview.ts';
import { createScreenHistory } from './screenHistory.ts';
import { renderOptionsPage } from './settings.ts';
import { animateChanges, createSheetMemory } from './sheetEffects.ts';
import { openSlotPanel } from './slotPanel.ts';
import { openStowPicker } from './stowPicker.ts';
import { uprightGate } from './uprightGate.ts';
import {
  hasOwnCharacter,
  holdsSheet,
  renderNoCharacter,
  renderWaiting,
  waitsToPlay,
} from './waitingRoom.ts';
import { renderWorldToolbar } from './worldToolbar.ts';
import './sheet.css';

export function createUi(root: HTMLElement, store: Store, brush: Brush, zoomPad: ZoomPad): void {
  const sheet = element('main', 'sheet');
  const layerSheet = element('main', 'sheet sheet--layer');
  const layer = element('div', 'sheet-layer', [layerSheet]);
  const close = button('settings__close sheet-layer__close', text('sheet_close'), () =>
    goToTab(store, brush, brush.get().masterOpen ? 'master' : 'sheet'),
  );
  close.textContent = '✕';
  const memory = createSheetMemory();
  const hand = element('div', 'hand-dock');
  const tabbar = element('div', 'tabbar-dock');
  const switchDock = element('div', 'map-switch-dock');
  const hintDock = element('div', 'first-hint-dock');
  const history = createScreenHistory(store, brush);
  const dice = button('dice-button', text('dice_open'), () => openDicePanel(root, store));
  dice.textContent = '🎲';
  const logButton = gameLogButton(root, store);
  const zoomButton = (label: string, shown: string, factor: number) => {
    const created = button('dice-button dice-button--small', label, () => zoomPad.nudge(factor));
    created.textContent = shown;
    return created;
  };
  const zoomButtons = [
    zoomButton(text('map_zoom_out'), '−', 1 / ZOOM_STEP),
    zoomButton(text('map_zoom_in'), '+', ZOOM_STEP),
  ];
  const zoomStack = element('div', 'map-zoom', [...zoomButtons].reverse());
  const partyDock = element('div', 'party-panel-dock');
  const campaignsPage =
    store.lobby && store.seat?.role === 'master' ? createCampaignsPage(store.lobby) : null;
  root.append(
    sheet,
    layer,
    hand,
    zoomStack,
    partyDock,
    switchDock,
    hintDock,
    tabbar,
    uprightGate(),
  );
  const sheetContent = (state: GameState): HTMLElement[] => {
    const monster =
      state.profile === 'master' && state.viewingMonster !== null
        ? state.monsters[state.viewingMonster]
        : undefined;
    if (store.seat && !hasOwnCharacter(store.seat, state)) {
      return [
        element('header', 'sheet__top', [element('h1', 'sheet__name', [store.seat.login])]),
        ...renderNoCharacter(),
      ];
    }
    const character = monster ?? state.characters[state.selected];
    if (!character) {
      return [];
    }
    const name = monster
      ? button('sheet__switch', text('monster_edit_open', { name: monster.name }), () =>
          openMonsterForm(root, store, monster.id),
        )
      : button('sheet__switch', text('party_open'), () => openParty(root, store));
    name.append(
      element('h1', 'sheet__name', [character.name]),
      element('span', 'sheet__chevron', [monster ? '✎' : '▾']),
    );
    if (monster) {
      name.style.setProperty('--rarity', rarityColor(monster.rarity));
      name.classList.add('sheet__switch--monster');
    }
    const back = monster
      ? [
          element('div', 'sheet__back', [
            textButton('text-button', text('back_to_party'), () =>
              store.dispatch({ type: 'viewMonster', id: null }),
            ),
            element('span', 'sheet__badge', [
              [
                text('monster_label', { value: monster.rarity }),
                ...(monster.family && state.monsterFamilies[monster.family]
                  ? [
                      text('monster_family', {
                        name: state.monsterFamilies[monster.family]?.name ?? '',
                      }),
                    ]
                  : []),
              ].join(' · '),
            ]),
          ]),
        ]
      : [];
    return [
      ...back,
      element('header', 'sheet__top', [
        element('div', 'sheet__who', [
          tokenButton(
            store,
            root,
            monster ? { kind: 'monster', id: monster.id } : { kind: 'character', id: character.id },
          ),
          name,
        ]),
      ]),
      ...(monster ? [] : renderRollCards(store, state)),
      ...(monster ? [] : renderFoundSection(store, state, character)),
      ...(monster ? [] : renderScene(root, store, state)),
      ...(monster || state.sceneRun ? [] : renderWaylaid(store, state)),
      ...(monster || state.sceneRun ? [] : renderRouteStop(store, state)),
      ...(monster || state.sceneRun ? [] : renderTravelProposal(store, state)),
      ...(monster ? [] : renderDecisionCards(store, state)),
      ...(monster ? [] : renderWaiting(store, state, character)),
      ...(monster ? [] : renderRewards(root, store, state, character)),
      ...(monster ? [] : renderNextQuest(store, brush, state)),
      renderCharacterSheet(
        store,
        state,
        character,
        (chosen) => openMergePanel(root, store, character.id, chosen),
        (slot) =>
          store.getState().profile === 'master'
            ? openSlotPanel(root, store, slot)
            : openPieceCard(root, store, slot),
        !monster,
        (copies) => openDeviceCard(root, store, character.id, copies),
        (place) => openStowPicker(root, store, character.id, place),
      ),
      ...(monster
        ? [
            renderLootSection(
              state,
              monster,
              () => openLootEditor(root, store, monster.id),
              () => openLootRoll(root, store, monster.id),
            ),
          ]
        : renderMasterTools(store, state, character)),
    ];
  };
  const renderLayer = (state: GameState, open: boolean, forced: boolean, mastering: boolean) => {
    layer.hidden = !open && !mastering;
    if (layer.hidden) {
      layerSheet.replaceChildren();
      return;
    }
    close.hidden = forced;
    layerSheet.replaceChildren(
      close,
      ...(mastering ? renderMasterScreen(root, store, brush, state) : sheetContent(state)),
    );
    layerSheet.classList.toggle('sheet--holding', state.hand !== null);
    animateChanges(layerSheet, memory);
  };
  const render = () => {
    const state = store.getState();
    const masterMap =
      state.profile === 'master' && state.viewingMap !== null
        ? state.maps[state.viewingMap]
        : undefined;
    const playerFightMap =
      state.profile === 'player' &&
      state.fight &&
      brush.get().playerView === 'fight' &&
      !waitsToPlay(state)
        ? state.maps[state.fight.map]
        : undefined;
    const preview = previewStore(brush);
    const shownState = preview?.getState() ?? state;
    const staged = stagedScene(shownState);
    root.classList.toggle('ui--stage', staged !== null);
    if (staged) {
      renderLayer(state, false, false, false);
      hintDock.replaceChildren();
      switchDock.replaceChildren();
      partyDock.replaceChildren();
      zoomStack.hidden = true;
      sheet.replaceChildren();
      const card = renderScene(root, preview ?? store, shownState, true);
      card[0]?.querySelector('.scene__options')?.prepend(
        ...autoButton(brush, shownState),
        textButton('text-button', text('scene_skip'), () =>
          brush.set({ stageSkips: brush.get().stageSkips + 1 }),
        ),
      );
      hand.replaceChildren(...card);
      return;
    }
    const map = masterMap ?? playerFightMap;
    const world = map === undefined && worldShown(state, brush.get());
    const tab = baseTab(state, brush.get());
    const forced = holdsSheet(store.seat, state, tab);
    const mastering = brush.get().masterOpen && state.profile === 'master';
    const open = (brush.get().sheetOpen && !mastering) || forced;
    renderLayer(state, open, forced, mastering);
    const building = state.creation !== null && charactersToBuild(state, store.seat).length > 0;
    const quiet = forced || building;
    const lesson = quiet ? [] : renderLesson(store, state);
    hintDock.replaceChildren(
      ...(quiet
        ? []
        : lesson.length > 0
          ? lesson
          : renderFirstHint(brush, state, {
              world,
              local: map !== undefined && !open && !mastering,
              sheet: open && !mastering,
              book: tab === 'book',
            })),
    );
    const layered = open || mastering;
    switchDock.replaceChildren(
      ...(tab === 'map' && !layered ? [renderMapSwitch(store, brush), photoButton(brush)] : []),
    );
    root.classList.toggle('ui--map', map !== undefined || world);
    root.classList.toggle('ui--world', world);
    tabbar.replaceChildren(renderTabBar(store, brush, history));
    const fight = map && state.fight && state.fight.map === map.id ? state.fight : null;
    const fightView = fight ? renderFightHud(root, store, brush, fight) : null;
    zoomStack.hidden = fightView === null || layered;
    partyDock.replaceChildren(...(fightView && !layered ? [fightView.panel] : []));
    root.classList.toggle('ui--fight', fightView !== null);
    hand.replaceChildren(
      ...(open || tab === 'book' ? renderHandBar(store, state) : []),
      ...(layered
        ? []
        : [
            ...renderRollCards(store, state),
            ...(fightView ? renderLeaveVote(store, state) : []),
            ...(fightView ? [element('div', 'fight-dock', [...fightView.dock])] : []),
            ...(map && !fightView ? [dice] : []),
            ...(map || world ? [logButton] : []),
            ...((world || map) && state.sceneRun ? renderScene(root, store, state, true) : []),
            ...(world && !state.sceneRun ? renderWaylaid(store, state, true) : []),
            ...(world && !state.sceneRun ? renderRouteStop(store, state, true) : []),
            ...(world && !state.sceneRun
              ? renderArrival(store, brush, mapShower(store, brush))
              : []),
            ...(tripCardShown(state, world, map !== undefined)
              ? renderTravelProposal(store, state, true)
              : []),
          ]),
    );
    if (world) {
      sheet.replaceChildren(renderWorldToolbar(root, store, brush));
      return;
    }
    if (map) {
      sheet.replaceChildren(
        fightView ? fightView.strip : renderMapToolbar(root, store, brush, map),
      );
      return;
    }
    if (tab === 'campaigns' && campaignsPage) {
      const top = element('header', 'sheet__top', [
        element('h1', 'sheet__name', [text('tab_campaigns')]),
      ]);
      if (sheet.contains(campaignsPage.element) && sheet.firstElementChild) {
        sheet.firstElementChild.replaceWith(top);
      } else {
        sheet.replaceChildren(top, campaignsPage.element);
      }
      campaignsPage.refresh();
      return;
    }
    if (tab === 'options') {
      sheet.replaceChildren(
        element('header', 'sheet__top', [element('h1', 'sheet__name', [text('tab_options')])]),
        renderOptionsPage(root, store, brush),
      );
      return;
    }
    if (tab === 'book' || tab === 'maps') {
      sheet.replaceChildren(
        element('header', 'sheet__top', [
          element('h1', 'sheet__name', [text(tab === 'book' ? 'tab_book' : 'tab_maps')]),
        ]),
        ...(tab === 'book' ? [renderBook(root, store, brush)] : renderMapsPage(root, store, brush)),
      );
      sheet.classList.toggle('sheet--holding', state.hand !== null);
    }
  };
  let queued = false;
  const renderSoon = () => {
    if (queued) {
      return;
    }
    queued = true;
    queueMicrotask(() => {
      queued = false;
      render();
    });
  };
  let fightMap = store.getState().fight?.map ?? null;
  store.subscribe(() => {
    const state = store.getState();
    const ended = fightMap !== null && state.fight === null;
    if (ended && state.profile === 'master' && state.viewingMap === fightMap) {
      goToMapView(store, brush, 'world');
    }
    fightMap = state.fight?.map ?? null;
  });
  let spoilsSeen = store.getState().spoils.length;
  store.subscribe(() => {
    const state = store.getState();
    if (state.spoils.length > spoilsSeen && foundWaiting(state)) {
      brush.set({ sheetOpen: true });
    }
    spoilsSeen = state.spoils.length;
  });
  watchRankUps(root, store);
  watchSceneKeys(root);
  watchSceneAuto(root, store, brush);
  const showTextSize = () =>
    document.documentElement.style.setProperty(
      '--text-scale',
      String(TEXT_SCALES[brush.get().textSize]),
    );
  brush.subscribe(showTextSize);
  showTextSize();
  store.subscribe(renderSoon);
  brush.subscribe(renderSoon);
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || root.querySelector('.catalogue')) {
      return;
    }
    if (brush.get().masterOpen) {
      goToTab(store, brush, 'master');
    } else if (brush.get().sheetOpen) {
      goToTab(store, brush, 'sheet');
    }
  });
  window.matchMedia(WIDE_BOOK).addEventListener('change', renderSoon);
  render();
}
