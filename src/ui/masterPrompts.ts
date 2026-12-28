import { text } from '../content/text/texts.ts';
import { decisionsDue } from '../core/decisions/decisions.ts';
import { personOn } from '../core/map/people.ts';
import { personPortrait } from '../core/map/personFace.ts';
import { type MasterPrompt, promptsOf } from '../core/quests/prompts.ts';
import { sayingOf } from '../core/quests/quests.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { safePlaceOf } from '../core/world/wipe.ts';
import { openDialogue } from './dialogue.ts';
import { element, textButton } from './dom.ts';
import { miniFace } from './faceBadge.ts';
import { doTableStep, tableCard } from './tablePrompts.ts';

interface PromptCard {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly accept: string | null;
  readonly face?: HTMLElement;
}

function stepCard(state: GameState, prompt: Extract<MasterPrompt, { kind: 'step' }>): PromptCard {
  const quest = state.quests[prompt.quest];
  const step = quest?.steps.find((each) => each.id === prompt.step);
  return {
    id: prompt.id,
    title: text('prompt_step_title'),
    body: text('prompt_step_body', { quest: quest?.name ?? '', step: step?.text ?? '' }),
    accept: text('prompt_step_accept'),
  };
}

function saysCard(state: GameState, prompt: Extract<MasterPrompt, { kind: 'says' }>): PromptCard {
  const person = personOn(state, prompt.map, prompt.person);
  return {
    id: prompt.id,
    title: text('prompt_says_title', { name: person?.name ?? '' }),
    body: `«${prompt.line ?? (person && sayingOf(state, prompt.map, person)) ?? ''}»`,
    accept: null,
    ...(person ? { face: miniFace(person.name, personPortrait(person)) } : {}),
  };
}

function sceneCard(state: GameState, prompt: Extract<MasterPrompt, { kind: 'scene' }>): PromptCard {
  const scene = state.scenes[prompt.scene];
  return {
    id: prompt.id,
    title: text('prompt_scene_title'),
    body: text('prompt_scene_body', {
      quest: state.quests[scene?.after ?? '']?.name ?? '',
      place: state.places[scene?.place ?? '']?.name ?? '',
    }),
    accept: text('prompt_scene_accept'),
  };
}

function cardOf(state: GameState, prompt: MasterPrompt): PromptCard | null {
  switch (prompt.kind) {
    case 'step':
      return stepCard(state, prompt);
    case 'says':
      return saysCard(state, prompt);
    case 'scene':
      return sceneCard(state, prompt);
    case 'table':
      return tableCard(state, prompt);
    case 'wipe':
      return {
        id: prompt.id,
        title: text('prompt_wipe_title'),
        body: text('prompt_wipe_body', {
          place: state.places[safePlaceOf(state) ?? '']?.name ?? '',
        }),
        accept: text('prompt_wipe_accept'),
      };
    case 'guide':
      return {
        id: prompt.id,
        title: text('prompt_guide_title'),
        body: text(prompt.step === 'inside' ? 'prompt_guide_inside' : 'prompt_guide_quest'),
        accept: text(
          prompt.step === 'inside' ? 'prompt_guide_inside_accept' : 'prompt_guide_quest_accept',
        ),
      };
    case 'tutorial':
      return {
        id: prompt.id,
        title: text('prompt_tutorial_title'),
        body: text('prompt_tutorial_body'),
        accept: text('prompt_tutorial_accept'),
      };
  }
}

const laterDecisions = new Set<string>();

function decisionCards(state: GameState): (PromptCard & { readonly decision: string })[] {
  return decisionsDue(state)
    .filter((decision) => !laterDecisions.has(decision.id))
    .map((decision) => ({
      id: `decision:${decision.id}`,
      decision: decision.id,
      title: text('prompt_decision_title'),
      body: decision.question,
      accept: text('prompt_decision_accept'),
    }));
}

export function watchMasterPrompts(root: HTMLElement, store: Store): void {
  const stack = element('div', 'master-prompts');
  stack.setAttribute('aria-live', 'polite');
  root.append(stack);
  let shown = '';
  const render = (state: GameState) => {
    const helping = state.profile === 'master' && state.playMode !== 'videogame';
    const prompts = helping ? promptsOf(state) : [];
    const due = helping ? decisionCards(state) : [];
    const key = [...prompts.map((each) => each.id), ...due.map((each) => each.id)].join('|');
    if (key === shown) {
      return;
    }
    shown = key;
    stack.replaceChildren(
      ...due.map((card) =>
        element('section', 'master-prompt', [
          element('strong', 'master-prompt__title', [card.title]),
          element('p', 'master-prompt__body', [card.body]),
          element('div', 'master-prompt__actions', [
            textButton('text-button text-button--primary', card.accept ?? '', () =>
              store.dispatch({ type: 'openDecision', decision: card.decision }),
            ),
            textButton('text-button', text('prompt_later'), () => {
              laterDecisions.add(card.decision);
              shown = '';
              render(store.getState());
            }),
          ]),
        ]),
      ),
      ...prompts.flatMap((prompt) => {
        const card = cardOf(state, prompt);
        if (!card) {
          return [];
        }
        const answer = (accept: boolean) =>
          store.dispatch({ type: 'answerPrompt', prompt: card.id, accept });
        return [
          element('section', 'master-prompt', [
            element('div', 'master-prompt__who', [
              ...(card.face ? [card.face] : []),
              element('strong', 'master-prompt__title', [card.title]),
            ]),
            element('p', 'master-prompt__body', [card.body]),
            element('div', 'master-prompt__actions', [
              ...(prompt.kind === 'says'
                ? [
                    textButton('text-button text-button--primary', text('prompt_says_show'), () => {
                      store.dispatch({
                        type: 'showVoice',
                        map: prompt.map,
                        person: prompt.person,
                        shown: true,
                      });
                      answer(false);
                    }),
                    textButton('text-button', text('prompt_says_open'), () => {
                      answer(false);
                      openDialogue(root, store, prompt.map, prompt.person);
                    }),
                  ]
                : []),
              ...(card.accept
                ? [
                    textButton('text-button text-button--primary', card.accept, () =>
                      prompt.kind === 'table' ? doTableStep(store, prompt) : answer(true),
                    ),
                  ]
                : []),
              textButton('text-button', text(card.accept ? 'prompt_later' : 'prompt_ok'), () =>
                answer(false),
              ),
            ]),
          ]),
        ];
      }),
    );
  };
  store.subscribe(render);
  render(store.getState());
}
