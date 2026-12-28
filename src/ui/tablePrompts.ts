import { type TextKey, text } from '../content/text/texts.ts';
import { leading, voters } from '../core/decisions/decisions.ts';
import type { MasterPrompt } from '../core/quests/prompts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { closingType, rollFightLoot } from './fightLoot.ts';

type TablePrompt = Extract<MasterPrompt, { kind: 'table' }>;

export function tableCard(state: GameState, prompt: TablePrompt) {
  const decision = prompt.target ? state.decisions[prompt.target] : undefined;
  const chosen = decision?.options.find((option) => option.id === leading(decision));
  const quest = prompt.target ? state.quests[prompt.target] : undefined;
  const place = prompt.target ? state.places[prompt.target] : undefined;
  const entry = place ? state.maps[place.maps[0] ?? ''] : undefined;
  return {
    id: prompt.id,
    title: text(`prompt_table_${prompt.step}_title` as TextKey, { place: place?.name ?? '' }),
    body: text(`prompt_table_${prompt.step}` as TextKey, {
      question: decision?.question ?? '',
      option: chosen?.text ?? '',
      quest: quest?.name ?? '',
      place: place?.name ?? '',
    }),
    accept: text(`prompt_table_${prompt.step}_accept` as TextKey, { map: entry?.name ?? '' }),
  };
}

export function doTableStep(store: Store, prompt: TablePrompt): void {
  const state = store.getState();
  switch (prompt.step) {
    case 'admit':
      store.dispatch({ type: 'admitEveryone' });
      return;
    case 'combat':
      store.dispatch({ type: 'beginCombat' });
      return;
    case 'end': {
      const { drop, rolls } = rollFightLoot(state);
      store.dispatch({ type: closingType(state), pieces: drop, rolls });
      return;
    }
    case 'decision': {
      const decision = prompt.target ? state.decisions[prompt.target] : undefined;
      const option = decision ? leading(decision) : null;
      if (decision && option) {
        store.dispatch({ type: 'closeDecision', decision: decision.id, option });
      }
      return;
    }
    case 'quest':
      if (prompt.target) {
        store.dispatch({ type: 'completeQuest', quest: prompt.target });
      }
      return;
    case 'enter': {
      const place = prompt.target ? state.places[prompt.target] : undefined;
      const map = place?.maps.find((each) => state.maps[each] !== undefined);
      if (map) {
        store.dispatch({
          type: 'startFight',
          map,
          characters: voters(state),
          monsters: [],
          exploring: true,
        });
        store.dispatch({ type: 'viewMap', map });
      }
      return;
    }
  }
}
