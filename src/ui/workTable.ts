import { text } from '../content/text/texts.ts';
import { dateText, durationText, hourText } from '../content/text/timeText.ts';
import { homeLevel } from '../core/home/homeLevels.ts';
import {
  collectProblem,
  dustCost,
  type Recipe,
  recipesFor,
  reworked,
  startProblem,
  type WorkProblem,
  type WorkRoom,
  workOf,
} from '../core/home/works.ts';
import type { GameState } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import type { Store } from '../core/state/store.ts';
import { element, markupBox, textButton } from './dom.ts';
import { ROOM_ICONS } from './homeBook.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece, honeLabel } from './piecePresenter.ts';
import { rarityColor, rarityLabel } from './rarityColors.ts';

const PROBLEMS: Readonly<
  Record<
    WorkProblem,
    | 'work_not_here'
    | 'work_level'
    | 'work_busy'
    | 'work_dust'
    | 'work_no_room'
    | 'work_not_ready'
    | 'work_no_weapon'
    | 'work_no_gem'
  >
> = {
  not_here: 'work_not_here',
  level: 'work_level',
  busy: 'work_busy',
  dust: 'work_dust',
  no_room: 'work_no_room',
  not_ready: 'work_not_ready',
  no_weapon: 'work_no_weapon',
  no_gem: 'work_no_gem',
};

export function dustText(needs: readonly number[]): string {
  return needs
    .flatMap((count, rarity) =>
      count > 0
        ? [text('work_dust_count', { count, dust: rarityLabel(text('work_dust_name'), rarity) })]
        : [],
    )
    .join(' · ');
}

function whenText(time: number): string {
  return text('work_when', { date: dateText(time), hour: hourText(time) });
}

export function currentWork(
  store: Store,
  state: GameState,
  character: string,
  room: WorkRoom,
): HTMLElement[] {
  const work = workOf(state, room);
  if (!work) {
    return [element('p', 'work-table__idle', [text('work_idle')])];
  }
  const view = describePiece(state, work.piece);
  if (!view) {
    return [];
  }
  const problem = collectProblem(state, character, room);
  const take = textButton('text-button text-button--primary', text('work_collect'), () =>
    store.dispatch({ type: 'collectWork', character, room }),
  );
  take.disabled = problem !== null;
  return [
    element('div', 'work-table__current', [
      markupBox('span', 'work-table__icon', pieceIcon(view)),
      element('div', 'work-table__what', [
        element('strong', '', [view.name]),
        element('small', 'work-table__when', [
          state.journey.time >= work.ready ? text('work_ready') : whenText(work.ready),
        ]),
      ]),
      take,
    ]),
  ];
}

function reworkRow(store: Store, state: GameState, character: string, recipe: Recipe): DetailRow {
  const hint = recipe.hones
    ? text('work_hone_hint', { hone: honeLabel(recipe.hones) })
    : text('work_slot_hint');
  const row = {
    id: recipe.id,
    icon: recipe.hones ? '✦' : '➕',
    title: recipe.hones ? text('work_hone', { hone: honeLabel(recipe.hones) }) : text('work_slot'),
  };
  const bank = state.characters[character]?.bank ?? [];
  const choices = bank.flatMap((piece, index) => {
    const made = reworked(state, recipe, piece);
    const view = piece && describePiece(state, piece);
    if (!made || !view) {
      return [];
    }
    const problem = startProblem(state, character, recipe, index);
    const go = textButton(
      'text-button text-button--primary',
      text('work_slot_to', { weapon: view.name, needs: dustText(dustCost(state, made)) }),
      () => store.dispatch({ type: 'startWork', character, recipe: recipe.id, piece: index }),
    );
    go.disabled = problem !== null;
    return [
      element('div', 'work-table__choice', [
        go,
        ...(problem ? [element('small', 'work-table__when', [text(PROBLEMS[problem])])] : []),
      ]),
    ];
  });
  return {
    ...row,
    subtitle: hint,
    aside: durationText(recipe.minutes),
    ...(homeLevel(state, recipe.room) < recipe.level ? { asideClass: 'ld__aside--short' } : {}),
    detail: () => [
      detailHero(row, hint),
      detailSection(text('work_needs'), [
        element('p', '', [text('work_takes', { time: durationText(recipe.minutes) })]),
        element('p', '', [text('work_level_needed', { level: recipe.level })]),
      ]),
      detailSection(
        text(recipe.hones ? 'work_hone_pick' : 'work_slot_pick'),
        choices.length > 0
          ? choices
          : [element('p', '', [text(recipe.hones ? 'work_no_gem' : 'work_no_weapon')])],
      ),
    ],
  };
}

export function workRows(
  store: Store,
  state: GameState,
  character: string,
  room: WorkRoom,
): DetailRow[] {
  return recipesFor(state, room).flatMap((recipe) => {
    if (recipe.makes === null) {
      return [reworkRow(store, state, character, recipe)];
    }
    const piece = newPieceFor(state, recipe.makes);
    const view = piece && describePiece(state, piece);
    if (!piece || !view) {
      return [];
    }
    const needs = dustCost(state, piece);
    const problem = startProblem(state, character, recipe);
    const row = {
      id: recipe.id,
      icon: pieceIcon(view),
      tint: rarityColor(view.rarity),
      title: view.name,
    };
    const go = textButton('text-button text-button--primary', text('work_start'), () =>
      store.dispatch({ type: 'startWork', character, recipe: recipe.id }),
    );
    go.disabled = problem !== null;
    return [
      {
        ...row,
        subtitle: dustText(needs),
        aside: durationText(recipe.minutes),
        ...(problem === 'level' ? { asideClass: 'ld__aside--short' } : {}),
        detail: () => [
          detailHero(row, view.description),
          detailSection(text('work_needs'), [
            element('p', '', [dustText(needs)]),
            element('p', '', [text('work_takes', { time: durationText(recipe.minutes) })]),
            element('p', '', [text('work_level_needed', { level: recipe.level })]),
          ]),
          detailActions([go], problem ? text(PROBLEMS[problem]) : ''),
        ],
      },
    ];
  });
}

export function openWorkTable(
  root: HTMLElement,
  store: Store,
  character: string,
  room: WorkRoom,
): void {
  openListDetail(root, store, 'work-table', (state) => {
    if (!state.characters[character]) {
      return null;
    }
    return {
      title: `${ROOM_ICONS[room]} ${text(`work_title_${room}`)}`,
      head: currentWork(store, state, character, room),
      rows: workRows(store, state, character, room),
      empty: text('work_none'),
    };
  });
}
