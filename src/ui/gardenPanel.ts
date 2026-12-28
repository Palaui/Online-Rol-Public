import { type TextKey, text } from '../content/text/texts.ts';
import { dateText, hourText } from '../content/text/timeText.ts';
import {
  flowerAt,
  gardenBeds,
  type PickProblem,
  pickProblem,
  VEGETABLE_BED,
} from '../core/home/garden.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { ROOM_ICONS } from './homeBook.ts';
import { type DetailRow, detailActions, detailHero, openListDetail } from './listDetail.ts';
import { rarityColor } from './rarityColors.ts';

const PROBLEMS: Readonly<Record<PickProblem, TextKey>> = {
  not_here: 'garden_not_here',
  no_bed: 'garden_no_bed',
  growing: 'garden_growing',
  no_room: 'work_no_room',
};

export function openGarden(root: HTMLElement, store: Store, character: string): void {
  openListDetail(root, store, 'garden-panel', (state) => {
    if (!state.characters[character]) {
      return null;
    }
    const rows: DetailRow[] = gardenBeds(state).map((bed) => {
      const ready = flowerAt(state, bed);
      const colour = text(`rarity_word_${bed}` as TextKey);
      const row = {
        id: String(bed),
        icon: '🌸',
        tint: rarityColor(bed),
        title: text('garden_bed', { colour }),
      };
      const when =
        state.journey.time >= ready
          ? text('garden_ready')
          : text('work_when', { date: dateText(ready), hour: hourText(ready) });
      const problem = pickProblem(state, character, bed);
      const pick = textButton('text-button text-button--primary', text('garden_pick'), () =>
        store.dispatch({ type: 'pickFlower', character, bed }),
      );
      pick.disabled = problem !== null;
      return {
        ...row,
        subtitle: when,
        detail: () => [
          detailHero(row, when),
          element('p', '', [text('garden_about', { colour })]),
          detailActions([pick], problem ? text(PROBLEMS[problem]) : ''),
        ],
      };
    });
    const vegetables = pickProblem(state, character, VEGETABLE_BED);
    const ripe = flowerAt(state, VEGETABLE_BED);
    const patch = {
      id: 'vegetables',
      icon: '🥕',
      title: text('garden_vegetables'),
    };
    const patchWhen =
      state.journey.time >= ripe
        ? text('garden_ready')
        : text('work_when', { date: dateText(ripe), hour: hourText(ripe) });
    const harvest = textButton('text-button text-button--primary', text('garden_pick'), () =>
      store.dispatch({ type: 'pickFlower', character, bed: VEGETABLE_BED }),
    );
    harvest.disabled = vegetables !== null;
    const vegetableRow: DetailRow[] =
      vegetables === 'no_bed'
        ? []
        : [
            {
              ...patch,
              subtitle: patchWhen,
              detail: () => [
                detailHero(patch, patchWhen),
                element('p', '', [text('garden_vegetables_about')]),
                detailActions([harvest], vegetables ? text(PROBLEMS[vegetables]) : ''),
              ],
            },
          ];
    return {
      title: `${ROOM_ICONS.garden} ${text('home_room_garden')}`,
      head: [element('p', 'home-book__intro', [text('garden_intro')])],
      rows: [...vegetableRow, ...rows],
      empty: text('garden_empty'),
    };
  });
}
