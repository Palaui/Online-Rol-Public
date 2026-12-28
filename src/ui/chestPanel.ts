import { text } from '../content/text/texts.ts';
import { MERGE_COPIES } from '../core/gems/devices.ts';
import type { BattleMap, Secret } from '../core/map/battleMap.ts';
import { chestLocked, isSprung } from '../core/map/secrets.ts';
import type { NewPiece } from '../core/state/actions.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { selectList } from './formControls.ts';
import { openLivePanel } from './livePanel.ts';
import { stockName } from './vendorEditor.ts';

export function anyPiece(state: GameState): NewPiece[] {
  return [
    ...MERGE_COPIES.map((copies): NewPiece => ({ kind: 'device', copies })),
    ...Object.values(state.weapons)
      .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))
      .map((weapon): NewPiece => ({ kind: 'weapon', weapon: weapon.id, gems: weapon.gems })),
    ...Object.values(state.gems)
      .sort((a, b) => a.rarity - b.rarity || a.name.localeCompare(b.name, 'ca'))
      .map((gem): NewPiece => ({ kind: 'gem', gem: gem.id })),
  ];
}

export function chestState(map: BattleMap, chest: Secret): string {
  if (isSprung(map, chest.id)) {
    return text('chest_opened');
  }
  if (chestLocked(map, chest.id)) {
    return text('chest_locked');
  }
  return (map.found[chest.id]?.length ?? 0) > 0 ? text('chest_found') : text('chest_hidden');
}

export function openChestPanel(
  root: HTMLElement,
  store: Store,
  mapId: string,
  chestId: string,
): void {
  let adding: NewPiece | undefined;
  openLivePanel(root, store, 'vendor-editor', ({ body, title, close }) => {
    const state = store.getState();
    const map = state.maps[mapId];
    const chest = map?.secrets.find((each) => each.id === chestId && each.kind === 'chest');
    if (!map || !chest) {
      close();
      return;
    }
    const save = (contents: readonly NewPiece[]) =>
      store.dispatch({ type: 'saveChest', map: map.id, chest: chest.id, contents });
    title.textContent = `${text('secret_chest')} · ${map.name}`;
    const choices = anyPiece(state);
    adding ??= choices[0];
    const picker = selectList(
      text('vendor_add'),
      choices.map((piece, index) => ({ value: String(index), label: stockName(state, piece) })),
      String(
        Math.max(
          0,
          choices.findIndex((piece) => JSON.stringify(piece) === JSON.stringify(adding)),
        ),
      ),
      (chosen) => {
        adding = choices[Number(chosen)];
      },
    );
    const opened = isSprung(map, chest.id);
    body.replaceChildren(
      element('p', 'field__hint', [chestState(map, chest)]),
      ...(chest.contents.length > 0
        ? chest.contents.map((piece, index) =>
            element('div', 'vendor-editor__item', [
              element('strong', 'vendor-editor__name', [stockName(state, piece)]),
              textButton('text-button text-button--danger', text('foes_remove'), () =>
                save(chest.contents.filter((_, at) => at !== index)),
              ),
            ]),
          )
        : [element('p', 'field__hint', [text('chest_empty')])]),
      element('div', 'map-toolbar__actions', [
        picker,
        textButton('text-button', text('vendor_add'), () => {
          if (adding) {
            save([...chest.contents, adding]);
          }
        }),
      ]),
      ...(opened
        ? []
        : [
            element('div', 'map-toolbar__actions', [
              textButton('text-button', text('chest_open_now'), () =>
                store.dispatch({ type: 'openChest', map: map.id, chest: chest.id }),
              ),
            ]),
          ]),
    );
  });
}
