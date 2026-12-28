import { type TextKey, text } from '../content/text/texts.ts';
import { personOn } from '../core/map/people.ts';
import { personPortrait } from '../core/map/personFace.ts';
import type { GameState } from '../core/state/gameState.ts';
import { directs } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { type AdviceKind, adviceShown } from '../core/tutorial/advice.ts';
import { lessonDue, TEACHER } from '../core/tutorial/lessons.ts';
import { element, textButton } from './dom.ts';
import { miniFace } from './faceBadge.ts';

export function adviceWords(kind: AdviceKind): string {
  return `${text('advice_wiped')} ${text(`advice_${kind}` as TextKey)}`;
}

export function renderLesson(store: Store, state: GameState): HTMLElement[] {
  const forAll = directs(state);
  const viewer = forAll ? null : state.selected;
  const lesson = lessonDue(state, viewer);
  const advice = lesson ? null : adviceShown(state, viewer);
  if (!lesson && !advice) {
    return [];
  }
  const words = lesson ? text(`lesson_${lesson}` as TextKey) : advice ? adviceWords(advice) : '';
  const close = () =>
    lesson
      ? store.dispatch(
          forAll
            ? { type: 'lessonSeen', lesson }
            : { type: 'lessonSeen', lesson, character: state.selected },
        )
      : store.dispatch(
          forAll ? { type: 'adviceSeen' } : { type: 'adviceSeen', character: state.selected },
        );
  const teacher = personOn(state, TEACHER.map, TEACHER.person);
  return [
    element('section', 'first-hint first-hint--lesson', [
      element('div', 'master-prompt__who', [
        ...(teacher ? [miniFace(teacher.name, personPortrait(teacher))] : []),
        element('strong', 'first-hint__title', [teacher?.name ?? '']),
      ]),
      element('p', 'first-hint__body', [`«${words}»`]),
      element('div', 'first-hint__actions', [
        textButton('text-button text-button--primary', text('hint_ok'), close),
      ]),
    ]),
  ];
}
