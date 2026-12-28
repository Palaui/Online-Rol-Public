import { text } from '../content/text/texts.ts';
import { gemCopies } from '../core/gems/copies.ts';
import {
  castable,
  evolutionChoices,
  type GemDraft,
  gemProblems,
  LARGEST_BONUS,
  LARGEST_SKILL_SIZE,
  LONGEST_COOLDOWN,
  LONGEST_DESCRIPTION,
  LONGEST_NAME,
  LONGEST_RANGE,
  LONGEST_SKILL_DISTANCE,
} from '../core/gems/editing.ts';
import {
  choosesTargets,
  copiesToMerge,
  type Evolution,
  GEM_TRAITS,
  GEM_TYPES,
  type GemTrait,
  givesStride,
  isSkillGem,
  isWeaponGem,
  MOST_SKILL_USES,
  PLAIN_SKILL,
  REST_KINDS,
  type RestKind,
  SKILL_AREAS,
  SKILL_EFFECTS,
  SKILL_TARGETS,
  type Skill,
  type SkillEffect,
  STATS,
  STRIDES,
  usesArea,
  usesDistance,
  WEAPON_ICONS,
} from '../core/gems/gems.ts';
import { FIRST_FACE, LAST_FACE } from '../core/gems/merging.ts';
import { suggestedRarity } from '../core/gems/power.ts';
import type { Store } from '../core/state/store.ts';
import { element, escapedHtml, textButton } from './dom.ts';
import { openPanel, rarityChoices } from './editorPanel.ts';
import { evolutionTable } from './evolutionTable.ts';
import { familyChoices } from './familyEditor.ts';
import { choices, field, selectList, stepper, textInput, toggles } from './formControls.ts';
import { gemIconSvg } from './gemIcon.ts';
import { affectsName, areaName, effectName, statLabel, typeLabel } from './piecePresenter.ts';
import { pieceSetField } from './pieceSetField.ts';
import { rarityColor } from './rarityColors.ts';
import { nameClash, nextRarityTools } from './rarityTools.ts';

const NEW_GEM: GemDraft = {
  name: '',
  type: 'playerPassive',
  rarity: 0,
  description: '',
  bonus: {},
  extractable: false,
  family: null,
  evolutions: [],
  skill: PLAIN_SKILL,
  stride: 'walking',
  casts: null,
};

const HEALING_EFFECTS: readonly SkillEffect[] = ['heal', 'revive'];
function skillControls(
  draft: GemDraft,
  changeSkill: (next: Partial<Skill>, rebuild?: boolean) => void,
): HTMLElement[] {
  const { skill } = draft;
  const effect = field(
    text('field_effect'),
    choices(
      SKILL_EFFECTS.map((each) => ({
        value: each,
        label: effectName(each),
        content: effectName(each),
      })),
      skill.effect,
      (chosen) =>
        changeSkill(
          { effect: chosen, affects: HEALING_EFFECTS.includes(chosen) ? 'allies' : 'foes' },
          true,
        ),
    ),
    text(`effect_about_${skill.effect}`),
  );
  const ownRange = skill.range !== null;
  const range = [
    field(
      text('field_skill_range'),
      choices(
        [
          { value: false, label: text('range_from_weapon'), content: text('range_from_weapon') },
          { value: true, label: text('range_own'), content: text('range_own') },
        ],
        ownRange,
        (own) => changeSkill({ range: own ? (skill.range ?? 1) : null }, true),
      ),
      text('skill_range_hint'),
    ),
    ...(skill.range === null
      ? []
      : [
          stepper(text('field_range'), skill.range, 1, LONGEST_RANGE, (value) =>
            changeSkill({ range: value }),
          ),
        ]),
  ];
  const area = [
    ...(usesArea(skill.effect)
      ? [
          field(
            text('field_area'),
            choices(
              SKILL_AREAS.map((each) => ({
                value: each,
                label: areaName(each),
                content: areaName(each),
              })),
              skill.area,
              (chosen) => changeSkill({ area: chosen }, true),
            ),
          ),
        ]
      : []),
    ...(choosesTargets(skill.effect)
      ? [
          field(
            text('field_affects'),
            choices(
              SKILL_TARGETS.map((each) => ({
                value: each,
                label: affectsName(each),
                content: affectsName(each),
              })),
              skill.affects,
              (affects) => changeSkill({ affects }),
            ),
          ),
        ]
      : []),
  ];
  const numbers = [
    ...(usesArea(skill.effect) && skill.area !== 'single'
      ? [
          stepper(text('field_size'), skill.size, 1, LARGEST_SKILL_SIZE, (size) =>
            changeSkill({ size }),
          ),
        ]
      : []),
    ...(usesDistance(skill.effect)
      ? [
          stepper(text('field_distance'), skill.distance, 0, LONGEST_SKILL_DISTANCE, (distance) =>
            changeSkill({ distance }),
          ),
        ]
      : []),
    stepper(text('field_cooldown'), skill.cooldown, 0, LONGEST_COOLDOWN, (cooldown) =>
      changeSkill({ cooldown }),
    ),
    stepper(text('field_uses'), skill.uses, 0, MOST_SKILL_USES, (uses) =>
      changeSkill({ uses }, uses > 0 !== skill.uses > 0),
    ),
  ];
  const restoredBy =
    skill.uses > 0
      ? [
          field(
            text('field_restored_by'),
            choices<RestKind>(
              REST_KINDS.map((kind) => ({
                value: kind,
                label: text(`rest_${kind}`),
                content: text(`rest_${kind}`),
              })),
              skill.restoredBy,
              (restoredBy) => changeSkill({ restoredBy }),
            ),
          ),
        ]
      : [];
  const reach = field(
    text('field_skill_reach'),
    choices<'weapon' | 'ranged' | 'melee'>(
      (['weapon', 'ranged', 'melee'] as const).map((kind) => ({
        value: kind,
        label: text(`skill_reach_${kind}`),
        content: text(`skill_reach_${kind}`),
      })),
      skill.ranged === undefined ? 'weapon' : skill.ranged ? 'ranged' : 'melee',
      (kind) => changeSkill({ ranged: kind === 'weapon' ? undefined : kind === 'ranged' }, true),
    ),
    text('skill_reach_hint'),
  );
  return [
    effect,
    ...range,
    ...area,
    element('div', 'steppers', numbers),
    ...restoredBy,
    reach,
    element('small', 'field__hint', [text('cooldown_hint')]),
    element('small', 'field__hint', [text('uses_hint')]),
  ];
}

export function openGemEditor(root: HTMLElement, store: Store, id?: string): void {
  const existing = id === undefined ? undefined : store.getState().gems[id];
  let draft: GemDraft = existing ?? NEW_GEM;
  const panel = openPanel(
    root,
    text(existing ? 'editor_gem_edit' : 'editor_gem_new'),
    () => store.dispatch({ type: 'saveGem', gem: draft, id }),
    id === undefined
      ? undefined
      : {
          copies: gemCopies(store.getState(), id),
          onDelete: () => store.dispatch({ type: 'deleteGem', id }),
        },
  );
  const refresh = () =>
    panel.refresh(
      gemIconSvg(draft.type, draft.rarity, draft.name),
      gemProblems(store.getState(), draft, id),
    );
  const rarityField = element('div', 'rarity-field');
  const suggestion = element('div', 'suggestion');
  const showSuggestion = () => {
    const suggested = suggestedRarity(draft);
    if (suggested === null) {
      suggestion.replaceChildren();
      return;
    }
    const use = textButton('text-button', text('rarity_use_suggestion'), () => {
      change({ rarity: suggested });
      showRarity();
    });
    use.disabled = suggested === draft.rarity;
    suggestion.replaceChildren(
      element('small', 'field__hint', [text('rarity_suggested', { value: suggested })]),
      use,
    );
  };
  const copies = element('p', 'field__hint');
  const showCopies = () => {
    const value = copiesToMerge(draft);
    copies.textContent = value ? text('copies_by_rarity', { value }) : text('copies_no_merge');
  };
  const clash = element('small', 'field__hint field__warning');
  const showClash = () => {
    clash.textContent = nameClash(store.getState(), draft.name, {
      kind: 'gem',
      id,
      type: draft.type,
    });
  };
  const change = (next: Partial<GemDraft>) => {
    draft = { ...draft, ...next };
    refresh();
    showSuggestion();
    showCopies();
    showClash();
  };
  const showRarity = () =>
    rarityField.replaceChildren(rarityChoices(draft.rarity, (rarity) => change({ rarity })));
  showRarity();
  showSuggestion();
  showCopies();
  const evolution = element('div', 'evolution');
  const skillField = element('div', 'skill-field');
  const changeSkill = (next: Partial<Skill>, rebuild = false) => {
    change({ skill: { ...draft.skill, ...next } });
    if (rebuild) {
      showSkill();
    }
  };
  const castsField = element('div', 'casts-field');
  const showCasts = () => {
    const skills = castable(store.getState());
    castsField.replaceChildren(
      ...(draft.type === 'consumable'
        ? [
            field(
              text('field_casts'),
              selectList(
                text('field_casts'),
                [
                  { value: '', label: '—' },
                  ...skills.map((gem) => ({ value: gem.id, label: gem.name })),
                ],
                draft.casts ?? '',
                (chosen) => change({ casts: chosen === '' ? null : chosen }),
              ),
              text('casts_hint'),
            ),
          ]
        : []),
    );
  };
  const strideField = element('div', 'stride-field');
  const showStride = () => {
    strideField.replaceChildren(
      ...(givesStride(draft.type)
        ? [
            field(
              text('field_stride'),
              choices(
                STRIDES.map((stride) => ({
                  value: stride,
                  label: text(`stride_${stride}`),
                  content: text(`stride_${stride}`),
                })),
                draft.stride,
                (stride) => change({ stride }),
              ),
              text('stride_hint'),
            ),
          ]
        : []),
    );
  };
  const traitField = element('div', 'trait-field');
  const showTrait = () => {
    traitField.replaceChildren(
      ...(givesStride(draft.type) && draft.type !== 'core'
        ? [
            field(
              text('gem_trait'),
              choices<GemTrait | null>(
                [
                  { value: null, label: text('gem_trait_none'), content: text('gem_trait_none') },
                  ...GEM_TRAITS.map((trait) => ({
                    value: trait,
                    label: text(`trait_${trait}`),
                    content: text(`trait_${trait}`),
                  })),
                ],
                draft.trait ?? null,
                (trait) => {
                  const { trait: _, ...rest } = draft;
                  draft = trait ? { ...rest, trait } : rest;
                  change({});
                },
              ),
              text('gem_trait_hint'),
            ),
          ]
        : []),
    );
  };
  const extractField = element('div', 'extract-field');
  const showExtract = () => {
    extractField.replaceChildren(
      ...(isWeaponGem(draft.type)
        ? [
            field(
              text('field_extractable'),
              choices(
                [
                  { value: true, label: text('choice_yes'), content: text('choice_yes') },
                  { value: false, label: text('choice_no'), content: text('choice_no') },
                ],
                draft.extractable,
                (extractable) => change({ extractable }),
              ),
              text('extractable_hint'),
            ),
            field(
              text('field_bound'),
              choices(
                [
                  { value: true, label: text('choice_yes'), content: text('choice_yes') },
                  { value: false, label: text('choice_no'), content: text('choice_no') },
                ],
                draft.bound === true,
                (bound) => {
                  const { bound: _, ...rest } = draft;
                  draft = bound ? { ...rest, bound: true } : rest;
                  change({});
                },
              ),
              text('bound_hint'),
            ),
            pieceSetField(draft.set, (set) => {
              const { set: _, ...rest } = draft;
              draft = set ? { ...rest, set } : rest;
              change({});
            }),
            field(
              text('field_fits'),
              toggles(
                WEAPON_ICONS.map((icon) => ({
                  value: icon,
                  label: text(`weapon_icon_${icon}`),
                  content: text(`weapon_icon_${icon}`),
                })),
                draft.fits ?? [],
                (fits) => {
                  const { fits: _, ...rest } = draft;
                  draft = fits.length > 0 ? { ...rest, fits } : rest;
                  change({});
                },
              ),
              text('fits_hint'),
            ),
          ]
        : []),
    );
  };
  const showSkill = () => {
    skillField.replaceChildren(
      ...(isSkillGem(draft.type) ? skillControls(draft, changeSkill) : []),
    );
  };
  const showEvolutions = () => {
    const options = [
      { value: null, label: text('evolution_none'), content: text('evolution_none') },
      ...evolutionChoices(store.getState(), draft, id).map((gem) => ({
        value: gem.id as string | null,
        label: gem.name,
        content: `${gemIconSvg(gem.type, gem.rarity)}<span>${escapedHtml(gem.name)}</span>`,
        color: rarityColor(gem.rarity),
      })),
    ];
    const setRows = (evolutions: Evolution[]) => {
      change({ evolutions });
      showEvolutions();
    };
    const only = draft.evolutions.length === 1 ? (draft.evolutions[0]?.gem ?? null) : null;
    evolution.replaceChildren(
      choices(options, draft.evolutions.length === 0 ? null : only, (gem) =>
        setRows(gem === null ? [] : [{ from: FIRST_FACE, to: LAST_FACE, gem }]),
      ),
      ...(draft.evolutions.length > 0
        ? [
            evolutionTable(
              evolutionChoices(store.getState(), draft, id),
              draft.evolutions.map(({ from, to, gem }) => ({ from, to, into: gem })),
              (rows) => setRows(rows.map(({ from, to, into }) => ({ from, to, gem: into }))),
            ),
          ]
        : []),
    );
    showSkill();
  };
  const types = choices(
    GEM_TYPES.map((type) => ({
      value: type,
      label: typeLabel(type),
      content: `${gemIconSvg(type, draft.rarity)}<span>${typeLabel(type)}</span>`,
    })),
    draft.type,
    (type) => {
      change({ type, evolutions: [], casts: null });
      showEvolutions();
      showExtract();
      showStride();
      showTrait();
      showCasts();
    },
    existing !== undefined,
  );
  showEvolutions();
  showExtract();
  showStride();
  showTrait();
  showCasts();
  const bonuses = STATS.map((stat) =>
    stepper(statLabel(stat), draft.bonus[stat] ?? 0, -LARGEST_BONUS, LARGEST_BONUS, (value) =>
      change({ bonus: { ...draft.bonus, [stat]: value } }),
    ),
  );
  const name = textInput(draft.name, LONGEST_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  const description = textInput(
    draft.description,
    LONGEST_DESCRIPTION,
    (value) => change({ description: value }),
    true,
  );
  description.setAttribute('aria-label', text('field_description'));
  panel.body.append(
    field(text('field_name'), element('div', 'field__stack', [name, clash])),
    field(text('field_type'), types, existing ? text('type_locked_hint') : ''),
    field(text('field_rarity'), element('div', 'rarity-field', [rarityField, suggestion])),
    field(text('field_description'), description),
    field(
      text('field_family'),
      familyChoices(store.getState(), 'gem', draft.family, (family) => change({ family })),
    ),
    field(text('field_bonus'), element('div', 'steppers', bonuses)),
    skillField,
    castsField,
    strideField,
    traitField,
    extractField,
    field(
      text('field_random_loot'),
      choices(
        [
          { value: true, label: text('choice_yes'), content: text('choice_yes') },
          { value: false, label: text('choice_no'), content: text('choice_no') },
        ],
        draft.randomLoot !== false,
        (randomLoot) => change({ randomLoot }),
      ),
      text('random_loot_hint'),
    ),
    field(text('field_evolution'), evolution, text('evolution_hint')),
    field(text('field_copies'), copies),
    ...nextRarityTools(store, 'gem', id, panel, (made) => openGemEditor(root, store, made)),
  );
  showClash();
  refresh();
  name.focus();
}
