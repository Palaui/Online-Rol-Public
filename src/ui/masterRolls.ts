import { text } from '../content/text/texts.ts';
import { voters } from '../core/decisions/decisions.ts';
import type { Stat } from '../core/gems/gems.ts';
import { HARDEST_ROLL } from '../core/master/requests.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field, selectList, stepper } from './formControls.ts';
import { whoPicker } from './masterPicks.ts';
import { rollStatLabel } from './requestCards.ts';
import { rollText } from './rollText.ts';

const ROLL_STATS: readonly (Stat | null)[] = [
  null,
  'perception',
  'initiative',
  'armourClassReduction',
  'damage',
  'armourClass',
  'damageReduction',
  'movement',
];

function openAskRoll(root: HTMLElement, store: Store): void {
  const state = store.getState();
  const chosen = new Set<string>(voters(state));
  let stat: Stat | null = 'perception';
  let difficulty: number | null = null;
  let secret = false;
  const panel = openPanel(
    root,
    text('master_rolls_title'),
    () => {
      if (chosen.size > 0) {
        store.dispatch({
          type: 'askRoll',
          id: `roll_${Date.now()}`,
          characters: [...chosen],
          stat,
          difficulty,
          secret,
          at: Date.now(),
        });
      }
    },
    undefined,
    text('master_rolls_ask'),
  );
  const hardness = stepper(text('master_rolls_difficulty'), 12, 1, HARDEST_ROLL, (value) => {
    difficulty = value;
  });
  hardness.hidden = true;
  const withDifficulty = textButton(
    'text-button',
    `🎯 ${text('master_rolls_with_difficulty')}`,
    () => {
      difficulty = difficulty === null ? 12 : null;
      hardness.hidden = difficulty === null;
      withDifficulty.setAttribute('aria-pressed', String(difficulty !== null));
    },
  );
  withDifficulty.setAttribute('aria-pressed', 'false');
  const hidden = textButton('text-button', text('master_rolls_secret'), () => {
    secret = !secret;
    hidden.setAttribute('aria-pressed', String(secret));
  });
  hidden.setAttribute('aria-pressed', 'false');
  const check = () => panel.say('', chosen.size > 0 ? [] : [text('master_pick_someone')]);
  panel.body.append(
    field(text('master_rolls_who'), whoPicker(state, chosen, check)),
    field(
      text('master_rolls_what'),
      selectList(
        text('master_rolls_what'),
        ROLL_STATS.map((each) => ({
          value: each ?? '',
          label: each ? rollStatLabel(each) : text('master_rolls_plain'),
        })),
        stat ?? '',
        (value) => {
          stat = (ROLL_STATS.find((each) => each === value) ?? null) as Stat | null;
        },
      ),
    ),
    element('div', 'master-picks', [withDifficulty, hardness, hidden]),
  );
  check();
}

export function rollsSection(root: HTMLElement, store: Store, state: GameState): HTMLElement {
  const rows = [...state.rollRequests].reverse().map((request) => {
    const what = [
      request.stat ? rollStatLabel(request.stat) : text('master_rolls_plain'),
      ...(request.difficulty === null ? [] : [`CD ${request.difficulty}`]),
      ...(request.secret ? ['🔒'] : []),
    ].join(' · ');
    const answers = request.characters.map((id) => {
      const name = characterName(state, id);
      const result = request.results[id];
      if (!result) {
        return element('li', 'field__hint', [`${name}: ${text('master_rolls_waiting')}`]);
      }
      const verdict =
        request.difficulty === null
          ? ''
          : result.total >= request.difficulty
            ? ` · ${text('master_rolls_pass')}`
            : ` · ${text('master_rolls_fail')}`;
      const bonus = result.total - result.face;
      const shown = rollText({
        spec: { count: 1, sides: 20, modifier: bonus },
        faces: [result.face],
        parts: request.stat ? [{ key: request.stat, value: bonus }] : [],
        ...(request.difficulty === null
          ? {}
          : { against: { key: 'difficulty' as const, value: request.difficulty } }),
      });
      return element('li', '', [`${name}: ${shown}${verdict}`]);
    });
    return element('article', 'master-request', [
      element('div', 'master-request__top', [
        element('strong', '', [what]),
        textButton('text-button', text('master_rolls_close'), () =>
          store.dispatch({ type: 'closeRoll', request: request.id }),
        ),
      ]),
      element('ul', 'master-request__answers', answers),
    ]);
  });
  return element('section', 'section master-rolls', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('master_rolls_title')]),
      textButton('text-button text-button--primary', `🎲 ${text('master_rolls_ask')}`, () =>
        openAskRoll(root, store),
      ),
    ]),
    ...(rows.length > 0 ? rows : [element('p', 'field__hint', [text('master_rolls_none')])]),
  ]);
}
