import { text } from '../content/text/texts.ts';
import { DEFAULT_LOOK } from '../core/character/look.ts';
import { voters } from '../core/decisions/decisions.ts';
import { rollDie } from '../core/loot/loot.ts';
import { speakerGroup, speakerPortrait } from '../core/scenes/sceneFaces.ts';
import {
  chapterEnded,
  DONE_STEP,
  runningStep,
  type Scene,
  type SceneStep,
  stepWaits,
} from '../core/scenes/scenes.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { decisionBody } from './decisionEntries.ts';
import { element, textButton } from './dom.ts';
import { tokenSvg } from './lookPanel.ts';
import { placeMark } from './placeCatalogue.ts';
import { rollText } from './rollText.ts';
import { openShop } from './shopPanel.ts';
import { typedLine } from './typedLine.ts';

function waitingLine(state: GameState, done: readonly string[]): HTMLElement[] {
  const missing = voters(state).filter((character) => !done.includes(character));
  return missing.length > 0 && done.length > 0
    ? [
        element('p', 'field__hint', [
          text('decision_waiting_for', {
            names: missing.map((id) => characterName(state, id)).join(', '),
          }),
        ]),
      ]
    : [];
}

function optionButtons(store: Store, state: GameState, step: SceneStep): HTMLElement[] {
  const run = state.sceneRun;
  const isMaster = state.profile === 'master';
  const votes = run?.votes ?? {};
  const buttons = (step.options ?? []).map((option) => {
    const who = Object.entries(votes)
      .filter(([, chosen]) => chosen === option.id)
      .map(([character]) => characterName(state, character));
    const pick = textButton(
      'text-button scene__option',
      who.length > 0 ? `${option.text} · ${who.join(', ')}` : option.text,
      () =>
        store.dispatch(
          isMaster
            ? { type: 'sceneVote', option: option.id }
            : { type: 'sceneVote', option: option.id, character: state.selected },
        ),
    );
    pick.setAttribute('aria-pressed', String(votes[state.selected] === option.id));
    return pick;
  });
  return [element('div', 'scene__options', buttons), ...waitingLine(state, Object.keys(votes))];
}

function rollTools(store: Store, state: GameState, step: SceneStep): HTMLElement[] {
  const check = step.roll;
  const rolls = state.sceneRun?.rolls ?? {};
  if (!check) {
    return [];
  }
  const isMaster = state.profile === 'master';
  const missing = voters(state).filter((character) => rolls[character] === undefined);
  const rolled = Object.entries(rolls).map(([character, value]) =>
    element('li', '', [
      `${characterName(state, character)}: 🎲 ${rollText({
        spec: { count: 1, sides: 20, modifier: 0 },
        faces: [value],
        against: { key: 'difficulty', value: check.difficulty },
      })}`,
    ]),
  );
  const mine = state.selected in state.characters && rolls[state.selected] === undefined;
  return [
    element('p', 'field__hint', [
      text('scene_roll', { about: check.about, difficulty: check.difficulty }),
    ]),
    ...(rolled.length > 0 ? [element('ul', 'book__facts', rolled)] : []),
    element('div', 'scene__options', [
      ...(mine && !isMaster
        ? [
            textButton('text-button text-button--primary', text('scene_roll_mine'), () =>
              store.dispatch({
                type: 'sceneRoll',
                character: state.selected,
                roll: rollDie(Math.random),
              }),
            ),
          ]
        : []),
      ...(isMaster
        ? [
            textButton('text-button text-button--primary', text('scene_roll_all'), () => {
              if (missing.length === 0) {
                store.dispatch({ type: 'sceneRoll', roll: rollDie(Math.random) });
              }
              for (const character of missing) {
                store.dispatch({ type: 'sceneRoll', character, roll: rollDie(Math.random) });
              }
            }),
          ]
        : []),
    ]),
    ...waitingLine(state, Object.keys(rolls)),
  ];
}

function nextTools(
  root: HTMLElement,
  store: Store,
  state: GameState,
  step: SceneStep,
): HTMLElement[] {
  const pressed = state.sceneRun?.pressed ?? [];
  const isMaster = state.profile === 'master';
  const shops = (step.effects ?? []).flatMap((effect) => {
    const scene = state.sceneRun ? state.scenes[state.sceneRun.scene] : undefined;
    const vendor =
      effect.kind === 'shop' ? scene?.vendors.find((each) => each.id === effect.vendor) : undefined;
    return vendor && state.selected in state.characters
      ? [
          textButton('text-button', text('scene_shop', { name: vendor.name }), () =>
            openShop(root, store, state.selected, vendor.id),
          ),
        ]
      : [];
  });
  const ends = step.id === DONE_STEP || !step.next;
  const go = textButton(
    'text-button text-button--primary scene__next',
    text(ends ? 'scene_end' : 'scene_next'),
    () =>
      store.dispatch(
        isMaster ? { type: 'sceneNext' } : { type: 'sceneNext', character: state.selected },
      ),
  );
  go.setAttribute('aria-pressed', String(pressed.includes(state.selected)));
  return [element('div', 'scene__options', [...shops, go]), ...waitingLine(state, pressed)];
}

function voiceLines(state: GameState, scene: Scene, step: SceneStep): HTMLElement[] {
  const key = `${scene.id}|${step.id}`;
  if (!step.speaker) {
    return [typedLine(key, step.text, 'scene__narration')];
  }
  const face = element('span', 'scene__face');
  face.innerHTML = tokenSvg(
    DEFAULT_LOOK,
    step.speaker,
    speakerPortrait(state, scene, step.speaker),
  );
  const group = speakerGroup(scene, step.speaker);
  return [
    element('div', 'scene__voice', [
      face,
      element('div', 'scene__said', [
        element('strong', `scene__name scene__name--${group ?? 'folk'}`, [step.speaker]),
        typedLine(key, step.text, 'scene__line'),
      ]),
    ]),
  ];
}

export function renderScene(
  root: HTMLElement,
  store: Store,
  state: GameState,
  floating = false,
): HTMLElement[] {
  const run = state.sceneRun;
  const step = runningStep(state);
  const scene = run ? state.scenes[run.scene] : undefined;
  const place = scene ? state.places[scene.place] : undefined;
  if (!run || !step || !scene || !place) {
    return [];
  }
  const held = step.decision ? state.decisions[step.decision.id] : undefined;
  const asked = held
    ? [element('p', 'decision__question', [held.question]), ...decisionBody(store, state, held)]
    : [];
  const controls = step.options
    ? optionButtons(store, state, step)
    : step.roll
      ? rollTools(store, state, step)
      : held && stepWaits(state, step)
        ? asked
        : [...asked, ...nextTools(root, store, state, step)];
  const chapter = chapterEnded(step);
  if (chapter !== null) {
    return [
      element('div', 'chapter-end', [
        element('section', 'chapter-end__card', [
          element('p', 'chapter-end__place', [`${placeMark(place.kind)} ${place.name}`]),
          element('p', 'chapter-end__text', [step.text]),
          element('h2', 'chapter-end__title', [text('scene_chapter_end', { chapter })]),
          ...controls,
        ]),
      ]),
    ];
  }
  const voice = step.speaker ? (speakerGroup(scene, step.speaker) ?? 'folk') : 'narrator';
  return [
    element('section', `section scene scene--${voice}${floating ? ' route-stop' : ''}`, [
      element('header', 'section__header', [
        element('h2', '', [`${placeMark(place.kind)} ${place.name}`]),
        ...(state.profile === 'master'
          ? [
              textButton('text-button', text('scene_leave'), () =>
                store.dispatch({ type: 'leaveScene' }),
              ),
            ]
          : []),
      ]),
      ...voiceLines(state, scene, step),
      ...controls,
    ]),
  ];
}
