import { attachAutosave, loadSavedGame } from './app/autosave.ts';
import { keepPreferences } from './app/preferences.ts';
import { attachSoundscape } from './app/soundscape.ts';
import { VERSION_LABEL } from './app/version.ts';
import { withNewContent } from './content/newContent.ts';
import { sampleCampaign } from './content/sampleCampaign.ts';
import { createBrush } from './core/map/brush.ts';
import { createZoomPad } from './core/map/zoomPad.ts';
import { createOnlineStore, type OnlineStore } from './core/online/onlineStore.ts';
import { CAMPAIGN_PATH, NO_LOGIN_CLOSE } from './core/online/protocol.ts';
import { createStore, type Store } from './core/state/store.ts';
import { createGame } from './game/createGame.ts';
import { type FightInsets, screenInsets } from './game/map/mapCamera.ts';
import { createSoundPlayer } from './platform/audio.ts';
import { campaignAddress, connectCampaign } from './platform/campaignSocket.ts';
import { savePhoto } from './platform/photo.ts';
import { createWebStorage } from './platform/storage.ts';
import { watchCombatBanner } from './ui/combatBanner.ts';
import { createConnectionBanner } from './ui/connectionBanner.ts';
import { createUi } from './ui/createUi.ts';
import { watchCreation } from './ui/creationScreen.ts';
import { decorEditHandler } from './ui/decorTools.ts';
import { watchDialogs } from './ui/dialogs.ts';
import { watchDiceTray } from './ui/diceTray.ts';
import { watchDirector } from './ui/director.ts';
import { requireElement } from './ui/dom.ts';
import { fightTileHandler, watchAutoFoes } from './ui/fightActions.ts';
import { mapEditHandler } from './ui/mapEditActions.ts';
import { watchMapToasts } from './ui/mapToasts.ts';
import { watchMasterPrompts } from './ui/masterPrompts.ts';
import { watchMountNews } from './ui/mountNews.ts';
import { watchPhotoMode } from './ui/photoMode.ts';
import { watchNotes } from './ui/requestCards.ts';
import { watchRestCards } from './ui/restCard.ts';
import { watchSimulations } from './ui/simulator.ts';
import { openStartMenu } from './ui/startMenu.ts';
import { createSteering } from './ui/steering.ts';
import { watchTableMachine } from './ui/tableMachine.ts';
import { watchTurnBanner } from './ui/turnBanner.ts';
import { watchValleyIntro } from './ui/valleyIntro.ts';
import { showVersionLabel } from './ui/versionLabel.ts';
import { worldTapHandler } from './ui/worldActions.ts';

const storage = createWebStorage();

function playHere(): void {
  const restored = loadSavedGame(storage);
  const saved = restored && withNewContent(restored);
  const store = createStore(saved ?? { ...sampleCampaign(), profile: 'master' });
  const autosave = attachAutosave(store, storage);
  window.addEventListener('pagehide', autosave.flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      autosave.flush();
    }
  });
  play(store, !saved);
}

function playOnline(address: string): void {
  const banner = createConnectionBanner(requireElement('ui'));
  let store: OnlineStore | null = null;
  const socket = connectCampaign(
    address,
    NO_LOGIN_CLOSE,
    (message) => {
      if (store) {
        store.receive(message);
        return;
      }
      if (message.type === 'welcome') {
        store = createOnlineStore(
          message.seat,
          message.state,
          socket.send,
          banner.refused,
          socket.tell,
          VERSION_LABEL,
        );
        store.receive(message);
        play(store, false);
      }
    },
    banner.status,
  );
}

function shownRect(selector: string): DOMRect | undefined {
  const rect = document.querySelector(selector)?.getBoundingClientRect();
  return rect && (rect.width > 0 || rect.height > 0) ? rect : undefined;
}

function play(store: Store, fresh: boolean): void {
  const brush = createBrush();
  const zoomPad = createZoomPad();
  keepPreferences(brush, storage);
  attachSoundscape(store, brush, createSoundPlayer());
  const TOOLBAR_GAP = 12;
  const STARTING_TOP_SPACE = 150;
  let measuredTop: number | null = null;
  const forgetTop = () => {
    measuredTop = null;
  };
  store.subscribe(forgetTop);
  brush.subscribe(forgetTop);
  window.addEventListener('resize', forgetTop);
  const topSpace = () => {
    measuredTop ??= (shownRect('.map-toolbar')?.bottom ?? STARTING_TOP_SPACE) + TOOLBAR_GAP;
    return measuredTop;
  };
  let measuredInsets: FightInsets | null = null;
  const forgetInsets = () => {
    measuredInsets = null;
  };
  store.subscribe(forgetInsets);
  brush.subscribe(forgetInsets);
  window.addEventListener('resize', forgetInsets);
  const fightInsets = (): FightInsets => {
    if (brush.get().photoMode) {
      return { top: 0, left: 0, right: 0, bottom: 0 };
    }
    if (measuredInsets) {
      return measuredInsets;
    }
    measuredInsets = screenInsets({
      screen: { width: window.innerWidth, height: window.innerHeight },
      topSpace: topSpace(),
      gap: TOOLBAR_GAP,
      tabBar: shownRect('.tabbar-dock'),
      toolbar: shownRect('.sheet > .map-toolbar'),
      partyPanel: shownRect('.party-panel'),
    });
    return measuredInsets;
  };
  const game = createGame(requireElement('game'), {
    store,
    brush,
    onFightTile: fightTileHandler(requireElement('ui'), store, brush),
    onEditTile: mapEditHandler(store, brush),
    onEditPoint: decorEditHandler(store, brush),
    onWorldTap: worldTapHandler(requireElement('ui'), store, brush),
    zoomPad,
    fightInsets,
    steer: createSteering(requireElement('ui'), store, brush),
  });
  const uiRoot = requireElement('ui');
  createUi(uiRoot, store, brush, zoomPad);
  watchAutoFoes(store, brush);
  watchDirector(store, brush);
  watchTableMachine(store);
  watchMapToasts(uiRoot, store, brush);
  watchSimulations(uiRoot, store, brush);
  watchTurnBanner(uiRoot, store);
  watchCombatBanner(uiRoot, store);
  watchNotes(uiRoot, store);
  watchMasterPrompts(uiRoot, store);
  watchDiceTray(uiRoot, store);
  watchRestCards(uiRoot, store);
  watchMountNews(uiRoot, store);
  showVersionLabel(uiRoot, VERSION_LABEL);
  watchPhotoMode(uiRoot, brush, () =>
    game.renderer.snapshot((image) => {
      if (image instanceof HTMLImageElement) {
        savePhoto(image);
      }
    }),
  );
  watchCreation(uiRoot, store);
  watchValleyIntro(uiRoot, store, brush);
  watchDialogs(uiRoot);
  if (fresh) {
    openStartMenu(uiRoot, store);
  }
}

const address = campaignAddress(window.location, CAMPAIGN_PATH);
if (address) {
  playOnline(address);
} else {
  playHere();
}
