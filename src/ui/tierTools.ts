import { text } from '../content/text/texts.ts';
import { pieceAt, type SlotRef } from '../core/character/slots.ts';
import { partyHasDevice } from '../core/gems/devices.ts';
import {
  dismantleYield,
  dustHeld,
  holdsGems,
  idOf,
  kindOf,
  rearmed,
  TIER_DEVICE,
  TIER_DUST,
  tierVariants,
} from '../core/gems/tiers.ts';
import { beingOf } from '../core/state/beings.ts';
import { pieceDiff } from '../core/state/compare.ts';
import type { GameState } from '../core/state/gameState.ts';
import { jewellerNear, rentPrice } from '../core/state/jewellers.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { diffParts } from './foundSection.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor, rarityLabel } from './rarityColors.ts';

export function tierTools(
  state: GameState,
  slot: SlotRef,
  close: () => void,
  store: Store,
): HTMLElement[] {
  const being = beingOf(state, slot.character);
  const piece = being && pieceAt(being, slot);
  const kind = piece ? kindOf(piece) : null;
  if (!being || !piece || !kind || slot.area === 'core') {
    return [];
  }
  const id = idOf(piece);
  const rarity = (kind === 'gem' ? state.gems[id] : state.weapons[id])?.rarity ?? 0;
  const dustName = rarityLabel(text('type_dust'), rarity);
  const tools: HTMLElement[] = [];
  const count = dismantleYield(state, piece);
  if (count > 0 && holdsGems(state, piece)) {
    tools.push(element('p', 'field__hint', [text('tier_dismantle_gems')]));
  }
  if (count > 0 && !holdsGems(state, piece)) {
    const sure = textButton(
      'text-button text-button--danger',
      text('tier_dismantle', { count, dust: dustName }),
      () => {
        if (sure.dataset.sure !== 'yes') {
          sure.dataset.sure = 'yes';
          sure.textContent = text('tier_dismantle_sure');
          return;
        }
        close();
        store.dispatch({ type: 'dismantle', slot });
      },
    );
    tools.push(sure);
  }
  const variants = tierVariants(state, kind, id);
  if (variants.length > 0) {
    const held = dustHeld(state, being, rarity);
    const owned = partyHasDevice(state, TIER_DEVICE);
    const goldsmith = owned ? null : jewellerNear(state, slot.character);
    const device = owned || goldsmith !== null;
    tools.push(
      element('p', 'field__hint', [
        text('tier_needs', { dust: dustName, held, need: TIER_DUST }),
        ' · ',
        owned
          ? text('tier_device_ready')
          : goldsmith
            ? text('tier_device_rent', { name: goldsmith.name, price: rentPrice(TIER_DEVICE) ?? 0 })
            : text('tier_device_missing'),
      ]),
    );
    for (const into of variants) {
      const made = newPieceFor(
        state,
        kind === 'gem' ? { kind: 'gem', gem: into } : { kind: 'weapon', weapon: into },
      );
      const view = made && describePiece(state, made);
      if (!made || !view) {
        continue;
      }
      const name = element('strong', '', [view.name]);
      name.style.color = rarityColor(view.rarity);
      const raise = textButton('text-button text-button--primary', text('tier_raise'), () => {
        close();
        store.dispatch({
          type: 'tierUp',
          slot,
          into,
          ...(goldsmith ? { rent: goldsmith.id } : {}),
        });
      });
      const fits = kind === 'gem' || rearmed(state, into, piece) !== null;
      raise.disabled = held < TIER_DUST || !device || !fits;
      if (!fits) {
        tools.push(element('p', 'field__hint', [text('tier_gems_no_room')]));
      }
      tools.push(
        element('div', 'tier-option', [
          element('span', 'tier-option__name', ['⬆ ', name]),
          element('span', 'found-target__diff', diffParts(pieceDiff(state, made, piece))),
          raise,
        ]),
      );
    }
  }
  return tools.length > 0 ? [element('div', 'tier-tools', tools)] : [];
}
