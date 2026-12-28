import { text } from '../content/text/texts.ts';
import { HIGHEST_RARITY, LOWEST_RARITY, STATS, type Stat } from '../core/gems/gems.ts';
import {
  type FilterKind,
  isFiltering,
  NO_FILTER,
  type PieceFilter,
} from '../core/gems/pieceFilter.ts';
import { isRevealed } from '../core/reveal/reveal.ts';
import type { GameState } from '../core/state/gameState.ts';
import { element, textButton } from './dom.ts';
import { selectList, toggles } from './formControls.ts';
import { statLabel, typeLabel } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

const RARITIES = Array.from(
  { length: HIGHEST_RARITY - LOWEST_RARITY + 1 },
  (_, step) => LOWEST_RARITY + step,
);
const remembered = new Map<string, PieceFilter>();

function kindLabel(kind: FilterKind): string {
  if (kind === 'weapon') {
    return text('weapon');
  }
  return kind === 'device' ? text('device') : typeLabel(kind);
}

function hasGems(kinds: readonly FilterKind[]): boolean {
  return kinds.some((kind) => kind !== 'weapon' && kind !== 'device');
}

function bonusKinds(kinds: readonly FilterKind[]): boolean {
  return kinds.some((kind) => kind !== 'device' && kind !== 'money' && kind !== 'consumable');
}

export function pieceFilterBar(
  state: GameState,
  start: PieceFilter,
  kinds: readonly FilterKind[],
  onChange: (filter: PieceFilter) => void,
  pickKind = true,
): HTMLElement {
  let filter = start;
  const search = element('input', 'input filter__search');
  search.type = 'search';
  search.value = filter.words;
  search.placeholder = text('filter_search');
  search.setAttribute('aria-label', text('filter_search'));
  const controls = element('div', 'filter__controls');
  const set = (next: Partial<PieceFilter>, redraw = false) => {
    filter = { ...filter, ...next };
    onChange(filter);
    if (redraw) {
      draw();
    } else {
      clear.hidden = !isFiltering(filter);
    }
  };
  const clear = textButton('text-button filter__clear', text('filter_clear'), () => {
    search.value = '';
    set(NO_FILTER, true);
  });
  const draw = () => {
    const families = Object.values(state.gemFamilies)
      .filter((family) =>
        Object.values(state.gems).some(
          (gem) =>
            gem.family === family.id &&
            (state.profile === 'master' || isRevealed(state, 'gem', gem.id)),
        ),
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'ca'));
    const selects = [
      ...(pickKind && kinds.length > 1
        ? [
            selectList(
              text('filter_kind'),
              [
                { value: '', label: text('filter_kind_all') },
                ...kinds.map((kind) => ({ value: kind, label: kindLabel(kind) })),
              ],
              filter.kind ?? '',
              (kind) => set({ kind: kind === '' ? null : (kind as FilterKind) }),
            ),
          ]
        : []),
      ...(hasGems(kinds) && families.length > 0
        ? [
            selectList(
              text('filter_family'),
              [
                { value: '', label: text('filter_family_all') },
                ...families.map((family) => ({ value: family.id, label: family.name })),
              ],
              filter.family ?? '',
              (family) => set({ family: family === '' ? null : family }),
            ),
          ]
        : []),
      ...(bonusKinds(kinds)
        ? [
            selectList(
              text('filter_stat'),
              [
                { value: '', label: text('filter_stat_all') },
                ...STATS.map((stat) => ({ value: stat, label: statLabel(stat) })),
              ],
              filter.stat ?? '',
              (stat) => set({ stat: stat === '' ? null : (stat as Stat) }),
            ),
          ]
        : []),
    ];
    const rarities = toggles(
      RARITIES.map((rarity) => ({
        value: rarity,
        label: text('rarity_choice', { value: rarity }),
        content: String(rarity),
        color: rarityColor(rarity),
      })),
      filter.rarities,
      (chosen) => set({ rarities: chosen }),
    );
    rarities.classList.add('filter__rarities');
    rarities.setAttribute('aria-label', text('filter_rarities'));
    clear.hidden = !isFiltering(filter);
    controls.replaceChildren(
      ...(selects.length > 0 ? [element('div', 'filter__selects', selects)] : []),
      element('div', 'filter__line', [rarities, clear]),
    );
  };
  search.addEventListener('input', () => set({ words: search.value }));
  draw();
  return element('div', 'filter', [search, controls]);
}

export function filteredList(
  key: string,
  state: GameState,
  kinds: readonly FilterKind[],
  unfiltered: () => HTMLElement[],
  filtered: (filter: PieceFilter) => HTMLElement[],
  pickKind = true,
): HTMLElement[] {
  const results = element('div', 'filter__results');
  const show = (filter: PieceFilter) => {
    remembered.set(key, filter);
    if (!isFiltering(filter)) {
      results.replaceChildren(...unfiltered());
      return;
    }
    const found = filtered(filter);
    results.replaceChildren(
      ...(found.length > 0
        ? [element('div', 'catalogue__list', found)]
        : [element('p', 'field__hint', [text('filter_none')])]),
    );
  };
  const kept = remembered.get(key) ?? NO_FILTER;
  const start = pickKind ? kept : { ...kept, kind: null };
  const bar = pieceFilterBar(state, start, kinds, show, pickKind);
  show(start);
  return [bar, results];
}
