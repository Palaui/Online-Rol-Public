import type { Store } from '../core/state/store.ts';
import { openLivePanel } from './livePanel.ts';
import { renderVendorEditor } from './vendorEditor.ts';

export function openVendorPanel(
  root: HTMLElement,
  store: Store,
  mapId: string,
  vendorId: string,
): void {
  let shown = '';
  openLivePanel(root, store, '', ({ body, title, close }) => {
    const map = store.getState().maps[mapId];
    const vendor = map?.vendors.find((each) => each.id === vendorId);
    if (!map || !vendor) {
      close();
      return;
    }
    title.textContent = `${vendor.name} · ${map.name}`;
    const key = JSON.stringify(vendor);
    if (key !== shown) {
      shown = key;
      body.replaceChildren(renderVendorEditor(store, map, vendor, close));
    }
  });
}
