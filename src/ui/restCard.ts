import { text } from '../content/text/texts.ts';
import { durationText, hourText } from '../content/text/timeText.ts';
import { mealOf } from '../core/home/homeSleep.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { type RestReport, restReportKey } from '../core/world/restReport.ts';
import { element, textButton } from './dom.ts';
import { openSheet } from './sheetMenu.ts';

function restLines(state: GameState, report: RestReport): HTMLElement[] {
  const rows = report.characters.map((each) =>
    element('li', 'rest-card__row', [
      element('strong', '', [characterName(state, each.id)]),
      element('span', each.healed > 0 ? 'rest-card__healed' : 'field__hint', [
        each.healed > 0 ? text('rest_card_healed', { value: each.healed }) : text('rest_card_full'),
      ]),
      ...(each.uses > 0
        ? [element('span', 'field__hint', [text('rest_card_uses', { value: each.uses })])]
        : []),
    ]),
  );
  return [
    element('p', 'rest-card__time', [
      text('rest_card_time', {
        from: hourText(report.from),
        to: hourText(report.to),
        span: durationText(report.to - report.from),
      }),
    ]),
    ...(report.kind === 'wait' ? [] : [element('ul', 'rest-card__rows', rows)]),
    ...(report.kit
      ? [element('p', '', [text('rest_card_kit', { who: characterName(state, report.kit) })])]
      : []),
    ...(report.payer && report.price
      ? [
          element('p', '', [
            text('rest_card_paid', {
              who: characterName(state, report.payer),
              price: report.price,
            }),
          ]),
        ]
      : []),
    ...(report.kind === 'home' && mealOf(state) > 0
      ? [element('p', '', [text('rest_card_meal', { value: mealOf(state) })])]
      : []),
    ...(report.kind === 'short'
      ? [
          element('p', 'field__hint', [
            text(report.dungeon ? 'rest_card_dungeon_again' : 'rest_card_short_again'),
          ]),
        ]
      : []),
  ];
}

export function oneAtATime(open: (close: () => void) => () => void): () => void {
  let closeShown = () => {};
  return () => {
    closeShown();
    let close = () => {};
    close = open(() => close());
    closeShown = close;
  };
}

export function watchRestCards(root: HTMLElement, store: Store): void {
  const first = store.getState().restReport;
  let shown = first ? restReportKey(first) : '';
  let latest: { state: GameState; report: RestReport } | null = null;
  const show = oneAtATime((close) => {
    if (!latest) {
      return () => {};
    }
    const { state, report } = latest;
    return openSheet(root, text(`rest_card_${report.kind}`), [
      element('div', 'rest-card', [
        ...restLines(state, report),
        textButton('text-button text-button--primary', text('rest_card_close'), close),
      ]),
    ]);
  });
  store.subscribe((state) => {
    const report = state.restReport;
    if (!report || restReportKey(report) === shown) {
      return;
    }
    shown = restReportKey(report);
    latest = { state, report };
    show();
  });
}
