import { type TextKey, text } from '../content/text/texts.ts';
import type { Look } from '../core/character/look.ts';
import {
  craftableLooks,
  craftDust,
  craftLevel,
  craftProblem,
  type JewelleryProblem,
  unfixDust,
  unfixProblem,
} from '../core/home/jewellery.ts';
import type { GameState } from '../core/state/gameState.ts';
import { fixedGems, weaponAt } from '../core/state/jewellers.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { ROOM_ICONS } from './homeBook.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { lookPreview } from './lookPanel.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor, rarityLabel } from './rarityColors.ts';
import { currentWork, dustText, workRows } from './workTable.ts';

const PROBLEMS: Readonly<Record<JewelleryProblem, TextKey>> = {
  not_here: 'work_not_here',
  level: 'work_level',
  no_gem: 'jewellery_no_gem',
  dust: 'work_dust',
  no_room: 'work_no_room',
  owned: 'jewellery_owned',
};

const WORKS = 'works';
const LOOKS = 'looks';

function unfixRows(store: Store, state: GameState, character: string): DetailRow[] {
  const being = state.characters[character];
  if (!being) {
    return [];
  }
  return fixedGems(state, being).map((from) => {
    const weapon = weaponAt(being, from);
    const gem = weapon?.gems[from.gem];
    const made = gem ? newPieceFor(state, { kind: 'gem', gem: gem.gem }) : null;
    const view = made && describePiece(state, made);
    const weaponName = weapon ? (state.weapons[weapon.weapon]?.name ?? '?') : '?';
    const cost = text('jewellery_cost', { dust: dustText(unfixDust(state, character, from)) });
    const action = { type: 'unfixAtHome', character, from } as const;
    const problem = unfixProblem(state, action);
    const go = textButton('text-button text-button--primary', text('jewellery_unfix'), () =>
      store.dispatch(action),
    );
    go.disabled = problem !== null;
    const row = {
      id: `unfix:${from.area}:${from.index}:${from.gem}`,
      icon: view ? pieceIcon(view) : '💎',
      ...(view ? { tint: rarityColor(view.rarity) } : {}),
      title: view?.name ?? '?',
    };
    const where = text('jeweller_in', { weapon: weaponName });
    return {
      ...row,
      subtitle: where,
      aside: dustText(unfixDust(state, character, from)),
      detail: () => [
        detailHero(row, where),
        detailSection(text('jeweller_heading'), [element('p', '', [cost])]),
        detailActions([go], problem ? text(PROBLEMS[problem]) : ''),
      ],
    };
  });
}

function lookRow(store: Store, state: GameState, character: string, look: Look): DetailRow {
  const rarity = look.craft ?? 0;
  const problem = craftProblem(state, character, look.id);
  const kind = text(`look_kind_${look.kind}`);
  const row = {
    id: `look:${look.id}`,
    icon: lookPreview(look),
    tint: rarityColor(rarity),
    title: look.name,
  };
  const go = textButton('text-button text-button--primary', text('jewellery_craft'), () =>
    store.dispatch({ type: 'craftLook', character, look: look.id }),
  );
  go.disabled = problem !== null;
  return {
    ...row,
    subtitle: `${rarityLabel(kind, rarity)} · ${dustText(craftDust(look))}`,
    ...(problem === 'owned' ? { mark: '✓', dim: true } : {}),
    ...(problem === 'level' ? { asideClass: 'ld__aside--short' } : {}),
    aside: text('jewellery_level', { level: craftLevel(rarity) }),
    detail: () => [
      detailHero(row, rarityLabel(kind, rarity)),
      detailSection(text('work_needs'), [
        element('p', '', [dustText(craftDust(look))]),
        element('p', '', [text('work_level_needed', { level: craftLevel(rarity) })]),
        element('p', '', [text('jewellery_craft_hint')]),
      ]),
      detailActions([go], problem ? text(PROBLEMS[problem]) : ''),
    ],
  };
}

export function openJewellery(root: HTMLElement, store: Store, character: string): void {
  openListDetail(root, store, 'jewellery-panel', (state, { tab }) => {
    if (!state.characters[character]) {
      return null;
    }
    const works = [
      ...unfixRows(store, state, character),
      ...workRows(store, state, character, 'jewellery'),
    ];
    const looks = craftableLooks(state).map((look) => lookRow(store, state, character, look));
    const showingLooks = tab === LOOKS;
    return {
      title: `${ROOM_ICONS.jewellery} ${text('home_room_jewellery')}`,
      head: [
        element('p', 'home-book__intro', [
          text(showingLooks ? 'jewellery_looks_intro' : 'jewellery_intro'),
        ]),
        ...(showingLooks ? [] : currentWork(store, state, character, 'jewellery')),
      ],
      tabs: [
        { id: WORKS, label: text('jewellery_tab_works'), count: works.length },
        { id: LOOKS, label: text('jewellery_tab_looks'), count: looks.length },
      ],
      rows: showingLooks ? looks : works,
      empty: text(showingLooks ? 'jewellery_no_looks' : 'jeweller_nothing'),
    };
  });
}
