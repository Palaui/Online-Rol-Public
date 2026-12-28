import { text } from '../content/text/texts.ts';
import { personPortrait } from '../core/map/personFace.ts';
import type { Trade } from '../core/shops/shops.ts';
import { coinValue } from '../core/shops/shops.ts';
import { exchangerWithin } from '../core/state/coinExchange.ts';
import { healerWithin, healingFor } from '../core/state/healers.ts';
import { fixedGems, jewellerWithin, unfixing, unfixPrice } from '../core/state/jewellers.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { exchangeRows } from './exchangeRows.ts';
import { faceSvg } from './faceBadge.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { openMergePanel } from './mergePanel.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';
import { PROBLEM_KEYS } from './shopPanel.ts';

function act(label: string, trade: Trade | null, onAct: () => void): HTMLElement {
  const go = textButton('text-button text-button--primary', label, onAct);
  go.disabled = !trade || 'problem' in trade;
  return go;
}

function problemOf(trade: Trade | null): string {
  return trade && 'problem' in trade ? text(PROBLEM_KEYS[trade.problem]) : '';
}

export function personServes(
  state: ReturnType<Store['getState']>,
  character: string,
  person: string,
) {
  return (
    healerWithin(state, character, person) ??
    jewellerWithin(state, character, person) ??
    exchangerWithin(state, character, person)
  );
}

export function openServices(
  root: HTMLElement,
  store: Store,
  character: string,
  person: string,
): void {
  openListDetail(root, store, 'service-panel', (state) => {
    const serving = personServes(state, character, person);
    const being = state.characters[character];
    if (!serving || !being) {
      return null;
    }
    const coins = being.bank.reduce((sum, piece) => sum + coinValue(state, piece), 0);
    const rows: DetailRow[] = [];
    const healer = healerWithin(state, character, person);
    if (healer) {
      const heal = { type: 'healAtPerson', character, person } as const;
      const trade = healingFor(state, heal);
      const row = { id: 'heal', icon: '❤️', title: text('heal_buy') };
      rows.push({
        ...row,
        subtitle: text('heal_offer', { value: healer.healPrice }),
        aside: text('shop_price', { value: healer.healPrice }),
        ...(healer.healPrice > coins ? { asideClass: 'ld__aside--short' } : {}),
        detail: () => [
          detailHero(row, text('heal_offer', { value: healer.healPrice })),
          detailActions(
            [act(text('heal_buy'), trade, () => store.dispatch(heal))],
            problemOf(trade),
          ),
        ],
      });
    }
    if (jewellerWithin(state, character, person)) {
      const row = { id: 'merge', icon: '⚒', title: text('jeweller_merge') };
      rows.push({
        ...row,
        subtitle: text('jeweller_merge_offer'),
        detail: () => [
          detailHero(row, text('jeweller_merge_offer')),
          detailActions([
            textButton('text-button text-button--primary', text('jeweller_merge_open'), () =>
              openMergePanel(root, store, character),
            ),
          ]),
        ],
      });
      for (const from of fixedGems(state, being)) {
        const holder = (from.area === 'weapons' ? being.weapons : being.bank)[from.index];
        const weapon = holder?.kind === 'weapon' ? holder : null;
        const gem = weapon?.gems[from.gem];
        const made = gem ? newPieceFor(state, { kind: 'gem', gem: gem.gem }) : null;
        const view = made && describePiece(state, made);
        const price = unfixPrice(state, being, from);
        const unfix = { type: 'unfixGem', character, person, from } as const;
        const trade = unfixing(state, unfix);
        const weaponName = weapon ? (state.weapons[weapon.weapon]?.name ?? '?') : '?';
        const row = {
          id: `unfix:${from.area}:${from.index}:${from.gem}`,
          icon: view ? pieceIcon(view) : '💎',
          ...(view ? { tint: rarityColor(view.rarity) } : {}),
          title: view?.name ?? '?',
        };
        rows.push({
          ...row,
          subtitle: text('jeweller_in', { weapon: weaponName }),
          aside: text('shop_price', { value: price }),
          ...(price > coins ? { asideClass: 'ld__aside--short' } : {}),
          detail: () => [
            detailHero(row, text('jeweller_in', { weapon: weaponName })),
            detailSection(text('jeweller_heading'), [
              element('p', '', [
                text('jeweller_offer', { gem: row.title, weapon: weaponName, value: price }),
              ]),
            ]),
            detailActions(
              [act(text('jeweller_unfix'), trade, () => store.dispatch(unfix))],
              problemOf(trade),
            ),
          ],
        });
      }
    }
    if (exchangerWithin(state, character, person)) {
      rows.push(...exchangeRows(store, state, character, person));
    }
    const face = element('span', 'shop-panel__face');
    face.innerHTML = faceSvg(serving.name, personPortrait(serving));
    return {
      title: serving.name,
      head: [
        element('div', 'shop-panel__seller', [
          face,
          ...(serving.says ? [element('p', 'shop-panel__says', [`«${serving.says}»`])] : []),
          element('span', 'shop-panel__coins', [
            element('small', 'shop-panel__purse-who', [being.name]),
            element('strong', 'shop-panel__purse-sum', [text('shop_price', { value: coins })]),
          ]),
        ]),
      ],
      rows,
      empty: text('jeweller_nothing'),
    };
  });
}
