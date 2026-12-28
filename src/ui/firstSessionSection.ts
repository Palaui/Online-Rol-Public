import { type TextKey, text } from '../content/text/texts.ts';
import { isWaiting } from '../core/character/creation.ts';
import { GUIDE_STEPS, guideNeeded, stepDone } from '../core/master/firstSession.ts';
import { questStatus } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { FIRST_QUEST } from '../core/tutorial/lessons.ts';
import { element, textButton } from './dom.ts';

export function firstSessionSection(store: Store, state: GameState): HTMLElement[] {
  if (state.profile !== 'master' || !guideNeeded(state)) {
    return [];
  }
  const waiting = Object.values(state.characters).some(isWaiting);
  const actions = [
    ...(waiting
      ? [
          textButton('text-button text-button--primary', text('guide_admit'), () =>
            store.dispatch({ type: 'admitEveryone' }),
          ),
        ]
      : []),
    ...(stepDone(state, 'inside') && questStatus(state, FIRST_QUEST) === null
      ? [
          textButton('text-button text-button--primary', text('guide_give'), () =>
            store.dispatch({ type: 'acceptQuest', quest: FIRST_QUEST }),
          ),
        ]
      : []),
  ];
  return [
    element('section', 'section first-session', [
      element('header', 'section__header', [
        element('h2', 'section__title', [text('guide_title')]),
      ]),
      element('p', 'field__hint', [text('guide_hint')]),
      element(
        'ul',
        'quest-steps',
        GUIDE_STEPS.map((step) => {
          const done = stepDone(state, step);
          return element('li', `quest-steps__step${done ? ' quest-steps__step--done' : ''}`, [
            `${done ? '☑' : '☐'} ${text(`guide_${step}` as TextKey)}`,
          ]);
        }),
      ),
      ...(actions.length > 0 ? [element('div', 'scene__options', actions)] : []),
    ]),
  ];
}
