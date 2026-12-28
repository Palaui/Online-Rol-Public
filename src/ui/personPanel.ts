import type { Store } from '../core/state/store.ts';
import { openLivePanel } from './livePanel.ts';
import { renderPersonEditor } from './personEditor.ts';

export function openPersonPanel(
  root: HTMLElement,
  store: Store,
  mapId: string,
  personId: string,
): void {
  let shown = '';
  openLivePanel(root, store, '', ({ body, title, close }) => {
    const map = store.getState().maps[mapId];
    const person = map?.people.find((each) => each.id === personId);
    if (!map || !person) {
      close();
      return;
    }
    title.textContent = `${person.name} · ${map.name}`;
    const key = JSON.stringify(person);
    if (key !== shown) {
      shown = key;
      body.replaceChildren(renderPersonEditor(store, map, person, close));
    }
  });
}
