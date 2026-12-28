import { text } from '../content/text/texts.ts';
import { type SceneFace, speakerPortrait } from '../core/scenes/sceneFaces.ts';
import {
  HIGHEST_SCENE_DIFFICULTY,
  LONGEST_SCENE_OPTION,
  LONGEST_SCENE_TEXT,
  LONGEST_SPEAKER,
  LOWEST_SCENE_DIFFICULTY,
  MOST_SCENE_BRANCHES,
  MOST_SCENE_OPTIONS,
  MOST_SCENE_STEPS,
  type Scene,
  type SceneBranch,
  type SceneEffect,
  type SceneStep,
  sceneFits,
} from '../core/scenes/scenes.ts';
import type { Store } from '../core/state/store.ts';
import type { Place } from '../core/world/places.ts';
import { DAY_PARTS } from '../core/world/sun.ts';
import { element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { faceEditor } from './faceEditor.ts';
import { choices, field, selectList, stepper, textInput, toggles } from './formControls.ts';

type StepKind = 'text' | 'options' | 'roll';

const END = '';
const OWN = 'own';
const PERSON = 'person:';
const VENDOR = 'vendor:';
const STARTING_DIFFICULTY = 12;
const CHAPTERS = [1, 2, 3, 4, 5, 6];

function kindOf(step: SceneStep): StepKind {
  return step.options ? 'options' : step.roll ? 'roll' : 'text';
}

function newStepId(scene: Scene): string {
  let count = scene.steps.length + 1;
  while (scene.steps.some((step) => step.id === `step_${count}`)) {
    count += 1;
  }
  return `step_${count}`;
}

function emptyScene(place: Place): Scene {
  return {
    id: `scene_${place.id.replace(/^place_/, '')}`,
    place: place.id,
    start: 'step_1',
    repeatable: false,
    vendors: [],
    steps: [{ id: 'step_1', text: '', next: null }],
  };
}

function money(store: Store): { value: string; label: string }[] {
  const { gems } = store.getState();
  return Object.values(gems)
    .filter((gem) => gem.type === 'money' || gem.type === 'dust')
    .sort((a, b) => a.type.localeCompare(b.type) || a.rarity - b.rarity)
    .map((gem) => ({
      value: gem.id,
      label: text(gem.type === 'money' ? 'scene_coin' : 'scene_dust', { rarity: gem.rarity }),
    }));
}

export function openSceneEditor(root: HTMLElement, store: Store, place: Place): void {
  const state = store.getState();
  const existing = Object.values(state.scenes).find((scene) => scene.place === place.id);
  let draft: Scene = existing ?? emptyScene(place);
  const panel = openPanel(
    root,
    text('scene_editor_title', { name: place.name }),
    () => store.dispatch({ type: 'saveScene', scene: draft }),
    existing
      ? { copies: 0, onDelete: () => store.dispatch({ type: 'deleteScene', scene: existing.id }) }
      : undefined,
  );
  const change = (next: Scene) => {
    draft = next;
    render();
  };
  const changeStep = (id: string, next: SceneStep) =>
    change({ ...draft, steps: draft.steps.map((step) => (step.id === id ? next : step)) });
  const targets = () => [
    { value: END, label: text('scene_target_end') },
    ...draft.steps.map((step, index) => ({
      value: step.id,
      label: `${index + 1}. ${step.text.slice(0, 40) || '…'}`,
    })),
  ];
  const target = (
    label: string,
    current: string | null | undefined,
    onPick: (next: string | null) => void,
  ) =>
    field(
      label,
      selectList(label, targets(), current ?? END, (value) => onPick(value === END ? null : value)),
    );

  const effectTools = (step: SceneStep): HTMLElement[] => {
    const effects = step.effects ?? [];
    const without = (kind: SceneEffect['kind']) => effects.filter((each) => each.kind !== kind);
    const set = (kind: SceneEffect['kind'], effect: SceneEffect | null) =>
      changeStep(step.id, { ...step, effects: [...without(kind), ...(effect ? [effect] : [])] });
    const give = effects.find((each) => each.kind === 'give');
    const coin = give?.kind === 'give' && give.pieces[0]?.kind === 'gem' ? give.pieces[0].gem : END;
    const reveal = effects.find((each) => each.kind === 'reveal');
    const quest = effects.find((each) => each.kind === 'quest');
    const healed = effects.some((each) => each.kind === 'heal');
    const look = effects.find((each) => each.kind === 'look');
    const chapter = effects.find((each) => each.kind === 'chapter');
    const mount = effects.find((each) => each.kind === 'mount');
    const now = store.getState();
    return [
      field(
        text('scene_mount'),
        selectList(
          text('scene_mount'),
          [
            { value: END, label: text('scene_nothing') },
            ...Object.values(now.mounts).flatMap((each) =>
              [0, 1].map((tier) => ({
                value: `${each.id}|${tier}`,
                label: text('scene_mount_tier', { name: each.name, tier }),
              })),
            ),
          ],
          mount?.kind === 'mount' ? `${mount.mount}|${mount.tier}` : END,
          (value) => {
            const [id, tier] = (value ?? '').split('|');
            set('mount', id ? { kind: 'mount', mount: id, tier: Number(tier) } : null);
          },
        ),
      ),
      field(
        text('scene_give'),
        selectList(
          text('scene_give'),
          [{ value: END, label: text('scene_nothing') }, ...money(store)],
          coin,
          (gem) => set('give', gem ? { kind: 'give', pieces: [{ kind: 'gem', gem }] } : null),
        ),
      ),
      field(
        text('scene_quest'),
        selectList(
          text('scene_quest'),
          [
            { value: END, label: text('scene_nothing') },
            ...Object.values(now.quests).map((each) => ({ value: each.id, label: each.name })),
          ],
          quest?.kind === 'quest' ? quest.quest : END,
          (id) => set('quest', id ? { kind: 'quest', quest: id } : null),
        ),
      ),
      field(
        text('scene_reveal'),
        toggles(
          Object.values(now.places)
            .filter((each) => each.id !== place.id)
            .map((each) => ({ value: each.id, label: each.name, content: each.name })),
          reveal?.kind === 'reveal' ? reveal.places : [],
          (places) => set('reveal', places.length > 0 ? { kind: 'reveal', places } : null),
        ),
      ),
      field(
        text('scene_heal'),
        choices(
          [
            { value: true, label: text('choice_yes'), content: text('choice_yes') },
            { value: false, label: text('choice_no'), content: text('choice_no') },
          ],
          healed,
          (heal) => set('heal', heal ? { kind: 'heal' } : null),
        ),
      ),
      field(
        text('scene_look'),
        selectList(
          text('scene_look'),
          [
            { value: END, label: text('scene_nothing') },
            ...Object.values(now.looks)
              .map((each) => ({ value: each.id, label: each.name }))
              .sort((a, b) => a.label.localeCompare(b.label, 'ca')),
          ],
          look?.kind === 'look' ? look.look : END,
          (id) => set('look', id ? { kind: 'look', look: id } : null),
        ),
      ),
      field(
        text('scene_chapter'),
        selectList(
          text('scene_chapter'),
          [
            { value: END, label: text('scene_nothing') },
            ...CHAPTERS.map((value) => ({
              value: String(value),
              label: text('scene_chapter_number', { chapter: value }),
            })),
          ],
          chapter?.kind === 'chapter' ? String(chapter.chapter) : END,
          (value) => set('chapter', value ? { kind: 'chapter', chapter: Number(value) } : null),
        ),
        text('scene_chapter_hint'),
      ),
    ];
  };

  const faceTools = (speaker: string): HTMLElement[] => {
    const now = store.getState();
    const face = draft.faces?.[speaker];
    const setFace = (next: SceneFace | null) => {
      const { [speaker]: _, ...others } = draft.faces ?? {};
      const faces = next ? { ...others, [speaker]: next } : others;
      const { faces: __, ...rest } = draft;
      change(Object.keys(faces).length > 0 ? { ...rest, faces } : rest);
    };
    const people = Object.values(now.maps).flatMap((map) =>
      map.people.map((person) => ({
        value: `${PERSON}${map.id}|${person.id}`,
        label: `${person.name} · ${map.name}`,
      })),
    );
    const vendors = draft.vendors.map((vendor) => ({
      value: `${VENDOR}${vendor.id}`,
      label: vendor.name,
    }));
    const current = !face
      ? END
      : 'person' in face
        ? `${PERSON}${face.person.map}|${face.person.person}`
        : 'vendor' in face
          ? `${VENDOR}${face.vendor}`
          : OWN;
    const pick = (value: string) => {
      if (value.startsWith(PERSON)) {
        const [map = '', person = ''] = value.slice(PERSON.length).split('|');
        setFace({ person: { map, person } });
      } else if (value.startsWith(VENDOR)) {
        setFace({ vendor: value.slice(VENDOR.length) });
      } else if (value === OWN) {
        setFace({ portrait: speakerPortrait(now, draft, speaker) });
      } else {
        setFace(null);
      }
    };
    return [
      field(
        text('scene_face'),
        selectList(
          text('scene_face'),
          [
            { value: END, label: text('scene_face_made') },
            { value: OWN, label: text('scene_face_own') },
            ...vendors,
            ...people,
          ],
          current,
          pick,
        ),
        text('scene_face_hint'),
      ),
      ...(face && 'portrait' in face
        ? [faceEditor(face.portrait, true, (portrait) => setFace(portrait ? { portrait } : null))]
        : []),
    ];
  };

  const branchTools = (step: SceneStep): HTMLElement[] => {
    const decisions = Object.values(store.getState().decisions);
    const first = decisions[0];
    const branches = step.branches ?? [];
    const setBranches = (next: readonly SceneBranch[]) => {
      const { branches: _, ...rest } = step;
      changeStep(step.id, next.length > 0 ? { ...rest, branches: next } : rest);
    };
    const swap = (at: number, branch: SceneBranch) =>
      setBranches(branches.map((each, which) => (which === at ? branch : each)));
    return [
      ...branches.map((branch, at) => {
        const decision = decisions.find((each) => each.id === branch.decision);
        return element('div', 'place__route', [
          field(
            text('scene_branch_decision'),
            selectList(
              text('scene_branch_decision'),
              decisions.map((each) => ({ value: each.id, label: each.question.slice(0, 60) })),
              branch.decision,
              (id) =>
                swap(at, {
                  ...branch,
                  decision: id,
                  option: decisions.find((each) => each.id === id)?.options[0]?.id ?? '',
                }),
            ),
          ),
          field(
            text('scene_branch_option'),
            selectList(
              text('scene_branch_option'),
              (decision?.options ?? []).map((option) => ({
                value: option.id,
                label: option.text.slice(0, 60),
              })),
              branch.option,
              (option) => swap(at, { ...branch, option }),
            ),
          ),
          target(text('scene_branch_then'), branch.next, (next) => swap(at, { ...branch, next })),
        ]);
      }),
      element('div', 'party__tools', [
        ...(first && branches.length < MOST_SCENE_BRANCHES
          ? [
              textButton('text-button', text('scene_add_branch'), () =>
                setBranches([
                  ...branches,
                  { decision: first.id, option: first.options[0]?.id ?? '', next: step.id },
                ]),
              ),
            ]
          : []),
        ...(branches.length > 0
          ? [
              textButton('text-button', text('scene_remove_branch'), () =>
                setBranches(branches.slice(0, -1)),
              ),
            ]
          : []),
      ]),
    ];
  };

  const stepTools = (step: SceneStep, index: number): HTMLElement => {
    const kind = kindOf(step);
    const plain = (next: Partial<SceneStep>) => {
      const { options: _, roll: __, next: ___, branches: ____, ...rest } = step;
      changeStep(step.id, { ...rest, ...next });
    };
    const body: HTMLElement[] = [];
    if (kind === 'text') {
      body.push(
        target(text('scene_then'), step.next, (next) => changeStep(step.id, { ...step, next })),
        ...branchTools(step),
      );
    }
    if (kind === 'options') {
      const options = step.options ?? [];
      body.push(
        ...options.map((option, at) =>
          element('div', 'place__route', [
            textInput(option.text, LONGEST_SCENE_OPTION, (value) => {
              draft = {
                ...draft,
                steps: draft.steps.map((each) =>
                  each.id === step.id
                    ? {
                        ...each,
                        options: (each.options ?? []).map((one, which) =>
                          which === at ? { ...one, text: value } : one,
                        ),
                      }
                    : each,
                ),
              };
              check();
            }),
            target(text('scene_then'), option.next, (next) =>
              changeStep(step.id, {
                ...step,
                options: options.map((one, which) => (which === at ? { ...one, next } : one)),
              }),
            ),
          ]),
        ),
        element('div', 'party__tools', [
          ...(options.length < MOST_SCENE_OPTIONS
            ? [
                textButton('text-button', text('scene_add_option'), () =>
                  changeStep(step.id, {
                    ...step,
                    options: [
                      ...options,
                      { id: `option_${options.length + 1}`, text: '', next: null },
                    ],
                  }),
                ),
              ]
            : []),
          ...(options.length > 2
            ? [
                textButton('text-button', text('scene_remove_option'), () =>
                  changeStep(step.id, { ...step, options: options.slice(0, -1) }),
                ),
              ]
            : []),
        ]),
      );
    }
    if (kind === 'roll' && step.roll) {
      const roll = step.roll;
      body.push(
        field(
          text('scene_roll_about'),
          textInput(roll.about, LONGEST_SPEAKER, (about) => {
            draft = {
              ...draft,
              steps: draft.steps.map((each) =>
                each.id === step.id && each.roll
                  ? { ...each, roll: { ...each.roll, about } }
                  : each,
              ),
            };
          }),
        ),
        field(
          text('scene_difficulty'),
          stepper(
            text('scene_difficulty'),
            roll.difficulty,
            LOWEST_SCENE_DIFFICULTY,
            HIGHEST_SCENE_DIFFICULTY,
            (difficulty) => changeStep(step.id, { ...step, roll: { ...roll, difficulty } }),
          ),
        ),
        target(text('scene_pass'), roll.pass, (pass) =>
          changeStep(step.id, { ...step, roll: { ...roll, pass } }),
        ),
        target(text('scene_fail'), roll.fail, (fail) =>
          changeStep(step.id, { ...step, roll: { ...roll, fail } }),
        ),
      );
    }
    return element('section', 'section scene-editor__step', [
      element('header', 'section__header', [
        element('h3', '', [text('scene_step', { value: index + 1 })]),
        ...(draft.steps.length > 1
          ? [
              textButton('text-button text-button--danger', text('scene_remove_step'), () =>
                change({
                  ...draft,
                  start:
                    draft.start === step.id
                      ? (draft.steps.find((each) => each.id !== step.id)?.id ?? '')
                      : draft.start,
                  steps: draft.steps
                    .filter((each) => each.id !== step.id)
                    .map((each) => ({
                      ...each,
                      ...(each.next === step.id ? { next: null } : {}),
                      ...(each.options
                        ? {
                            options: each.options.map((one) =>
                              one.next === step.id ? { ...one, next: null } : one,
                            ),
                          }
                        : {}),
                      ...(each.roll
                        ? {
                            roll: {
                              ...each.roll,
                              pass: each.roll.pass === step.id ? null : each.roll.pass,
                              fail: each.roll.fail === step.id ? null : each.roll.fail,
                            },
                          }
                        : {}),
                    })),
                }),
              ),
            ]
          : []),
      ]),
      field(
        text('scene_speaker'),
        textInput(step.speaker ?? '', LONGEST_SPEAKER, (speaker) => {
          const { speaker: _, ...rest } = step;
          draft = {
            ...draft,
            steps: draft.steps.map((each) =>
              each.id === step.id ? (speaker.trim() ? { ...rest, speaker } : rest) : each,
            ),
          };
        }),
      ),
      ...(step.speaker ? faceTools(step.speaker) : []),
      field(
        text('scene_text'),
        textInput(
          step.text,
          LONGEST_SCENE_TEXT,
          (value) => {
            draft = {
              ...draft,
              steps: draft.steps.map((each) =>
                each.id === step.id ? { ...each, text: value } : each,
              ),
            };
            check();
          },
          true,
        ),
      ),
      field(
        text('scene_kind'),
        choices<StepKind>(
          (['text', 'options', 'roll'] as const).map((value) => ({
            value,
            label: text(`scene_kind_${value}`),
            content: text(`scene_kind_${value}`),
          })),
          kind,
          (chosen) => {
            if (chosen === 'text') {
              plain({ next: null });
            } else if (chosen === 'options') {
              plain({
                options: [
                  { id: 'option_1', text: '', next: null },
                  { id: 'option_2', text: '', next: null },
                ],
              });
            } else {
              plain({
                roll: { about: '', difficulty: STARTING_DIFFICULTY, pass: null, fail: null },
              });
            }
          },
        ),
      ),
      ...body,
      ...effectTools(step),
    ]);
  };

  const check = () => {
    panel.say('🎭', sceneFits(store.getState(), draft) ? [] : [text('scene_not_ready')]);
  };

  const render = () => {
    panel.body.replaceChildren(
      field(
        text('scene_repeatable'),
        choices(
          [
            { value: false, label: text('scene_once'), content: text('scene_once') },
            { value: true, label: text('scene_always'), content: text('scene_always') },
          ],
          draft.repeatable,
          (repeatable) => change({ ...draft, repeatable }),
        ),
        text('scene_repeatable_hint'),
      ),
      field(
        text('scene_after'),
        selectList(
          text('scene_after'),
          [
            { value: END, label: text('scene_after_arrival') },
            ...Object.values(store.getState().quests).map((quest) => ({
              value: quest.id,
              label: text('scene_after_quest', { quest: quest.name }),
            })),
          ],
          draft.after ?? END,
          (after) => {
            const { after: _, ...rest } = draft;
            change(after ? { ...rest, after } : rest);
          },
        ),
        text('scene_after_hint'),
      ),
      field(
        text('scene_when'),
        choices(
          DAY_PARTS.map((part) => ({
            value: part,
            label: text(`scene_when_${part}`),
            content: text(`scene_when_${part}`),
          })),
          draft.when ?? 'any',
          (when) => {
            const { when: _, ...rest } = draft;
            change(when === 'any' ? rest : { ...rest, when });
          },
        ),
      ),
      field(
        text('scene_done_text'),
        textInput(
          draft.doneText ?? '',
          LONGEST_SCENE_TEXT,
          (value) => {
            const { doneText: _, ...rest } = draft;
            draft = value.trim() ? { ...rest, doneText: value } : rest;
          },
          true,
        ),
        text('scene_done_hint'),
      ),
      target(text('scene_start'), draft.start, (start) =>
        change({ ...draft, start: start ?? draft.start }),
      ),
      ...draft.steps.map(stepTools),
      element('div', 'party__tools', [
        ...(draft.steps.length < MOST_SCENE_STEPS
          ? [
              textButton('text-button', text('scene_add_step'), () =>
                change({
                  ...draft,
                  steps: [...draft.steps, { id: newStepId(draft), text: '', next: null }],
                }),
              ),
            ]
          : []),
      ]),
    );
    check();
  };
  render();
}
