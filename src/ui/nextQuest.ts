import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { personOn } from '../core/map/people.ts';
import { currentMainQuest, questReady } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element } from './dom.ts';
import { goToTab } from './navigation.ts';
import { mainLabel, nextStepText } from './questEntries.ts';

export function renderNextQuest(store: Store, brush: Brush, state: GameState): HTMLElement[] {
  const quest = currentMainQuest(state);
  if (!quest?.main) {
    return [];
  }
  const ready = questReady(state, quest);
  const from = quest.giver;
  const giver = from && personOn(state, from.map, from.person);
  const step = ready
    ? text('next_quest_ready', { name: giver?.name ?? '' })
    : nextStepText(state, quest);
  const open = button('next-quest', text('next_quest_open', { name: quest.name }), () => {
    goToTab(store, brush, 'book');
    brush.set({ bookPage: { chapter: 'quests', section: null, entry: quest.id } });
  });
  open.append(
    element('span', `next-quest__mark${ready ? ' next-quest__mark--ready' : ''}`, [
      ready ? '✔' : '!',
    ]),
    element('span', 'next-quest__text', [
      element('small', '', [text('next_quest_label', { line: mainLabel(quest.main) })]),
      element('strong', '', [quest.name]),
      ...(step ? [element('span', '', [step])] : []),
    ]),
  );
  return [open];
}
