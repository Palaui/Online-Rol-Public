import { type TextKey, text } from '../content/text/texts.ts';
import {
  allStyles,
  type CharacterLook,
  cleanInitials,
  colourOf,
  DEFAULT_LOOK,
  FOE_LOOK,
  faceLock,
  faceOf,
  faceOptions,
  frameOf,
  initialsOf,
  type Look,
  type LookKind,
  lookColour,
  lookOf,
  MOST_INITIALS,
  markColour,
  mayRestyle,
  PLAIN_COLOUR_NAMES,
  PLAIN_ICONS,
  portraitOf,
  SPECIAL_COLOUR_NAMES,
  SPECIAL_ICONS,
  SPECIAL_STYLES,
  shineOf,
  stylesFor,
} from '../core/character/look.ts';
import {
  BACKDROP_SHARE,
  backdropBase,
  backdropMarks,
  effectMarks,
} from '../core/character/lookMarks.ts';
import {
  frameMarkPoints,
  type Point,
  spikeOf,
  starPoints,
  tokenShape,
} from '../core/character/lookShapes.ts';
import { cleanLogin, LONGEST_LOGIN } from '../core/character/player.ts';
import {
  defaultFace,
  PERSON_PARTS,
  type PersonPart,
  type Portrait,
} from '../core/character/portrait.ts';
import { portraitShapes } from '../core/character/portraitShapes.ts';
import { LONGEST_NAME } from '../core/gems/editing.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element, escapedHtml, textButton } from './dom.ts';
import { field, textInput } from './formControls.ts';
import { portraitFields } from './portraitEditor.ts';
import { portraitSvg } from './portraitSvg.ts';
import { roomStyleName, roomStyleSvg } from './roomStyleNames.ts';
import { openSheet } from './sheetMenu.ts';

const INK = '#1a1612';
const PARCHMENT = BACKDROP_SHARE;
const BACKDROP_STILL = 0.2;
const PORTRAIT = 1.02;
const BADGE = 30;

export function lookPreview(look: Look): string {
  if (look.kind === 'room') {
    return roomStyleSvg(look.style);
  }
  const face = look.kind === 'face' ? faceOf(look.style) : null;
  if (face) {
    const portrait = { ...defaultFace(look.name), [face.part]: face.option } as Portrait;
    return tokenSvg({ ...DEFAULT_LOOK, initials: '' }, look.name, portrait);
  }
  const shown =
    look.kind === 'icon'
      ? { ...DEFAULT_LOOK, icon: look.style }
      : look.kind === 'colour'
        ? { ...DEFAULT_LOOK, colour: look.style }
        : look.kind === 'frame'
          ? { ...DEFAULT_LOOK, frame: look.style }
          : look.kind === 'background'
            ? { ...DEFAULT_LOOK, background: look.style }
            : { ...DEFAULT_LOOK, effect: look.style };
  return tokenSvg({ ...shown, initials: '' }, look.name, null);
}
const SCALE = 40;

function svgPoints(points: readonly Point[], scale: number): string {
  return points.map(([x, y]) => `${(x * scale).toFixed(1)},${(y * scale).toFixed(1)}`).join(' ');
}

function effectSvg(look: CharacterLook): string {
  const colour = colourOf(look);
  return effectMarks(look.effect, 0.2)
    .map((mark) => {
      const fill = mark.colour ?? colour;
      const x = (mark.x * SCALE).toFixed(1);
      const y = (mark.y * SCALE).toFixed(1);
      const size = mark.size * SCALE;
      if (mark.shape === 'star') {
        const long = (size * 2.2).toFixed(1);
        return `<path d="M${x},${y} m-${size.toFixed(1)},0 l${size.toFixed(1)},-${long} l${size.toFixed(1)},${long} l-${size.toFixed(1)},${long} z" fill="${fill}" opacity="${mark.alpha.toFixed(2)}"/>`;
      }
      return `<circle cx="${x}" cy="${y}" r="${size.toFixed(1)}" fill="${fill}" opacity="${mark.alpha.toFixed(2)}"/>`;
    })
    .join('');
}

function frameSvg(look: CharacterLook, outline: readonly Point[]): string {
  const frame = frameOf(look);
  if (!frame) {
    return '';
  }
  return frame.marks
    .map((mark) => {
      const points = frameMarkPoints(outline, mark);
      const colour = markColour(look, frame, mark);
      if (mark.kind === 'ring') {
        return `<polygon points="${svgPoints(points, SCALE)}" fill="none" stroke="${colour}" stroke-width="${(mark.width * SCALE * 2).toFixed(1)}" stroke-linejoin="round"/>`;
      }
      if (mark.kind === 'dots') {
        return points
          .map(
            ([x, y]) =>
              `<circle cx="${(x * SCALE).toFixed(1)}" cy="${(y * SCALE).toFixed(1)}" r="${(mark.size * SCALE).toFixed(1)}" fill="${colour}"/>`,
          )
          .join('');
      }
      return points
        .map(
          (point) =>
            `<polygon points="${svgPoints(spikeOf(point, mark.length), SCALE)}" fill="${colour}"/>`,
        )
        .join('');
    })
    .join('');
}

function backdropSvg(look: CharacterLook, outline: readonly Point[]): string {
  const marks = [
    ...backdropMarks(look, outline, null),
    ...backdropMarks(look, outline, BACKDROP_STILL),
  ];
  return marks
    .map((mark) => {
      const x = mark.x * SCALE;
      const y = mark.y * SCALE;
      const size = mark.size * SCALE;
      const paint = `fill="${mark.colour}" opacity="${mark.alpha.toFixed(2)}"`;
      if (mark.shape === 'square') {
        return `<rect x="${(x - size).toFixed(1)}" y="${(y - size).toFixed(1)}" width="${(size * 2).toFixed(1)}" height="${(size * 2).toFixed(1)}" ${paint}/>`;
      }
      if (mark.shape === 'star') {
        return `<polygon points="${svgPoints(starPoints(mark.x, mark.y, mark.size), SCALE)}" ${paint}/>`;
      }
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" ${paint}/>`;
    })
    .join('');
}

let clipCount = 0;

export function tokenSvg(
  look: CharacterLook,
  name: string,
  portrait: Portrait | null = portraitOf(look, name, false),
): string {
  const outline = tokenShape(look.icon);
  const colour = colourOf(look);
  const shine = shineOf(look);
  const glint = shine
    ? `<animate attributeName="fill" values="${colour};${shine};${colour}" dur="2.4s" repeatCount="indefinite"/>`
    : '';
  const initials = escapedHtml(initialsOf(look));
  clipCount += 1;
  const clip = `token-clip-${clipCount}`;
  const inner = svgPoints(outline, SCALE * PARCHMENT);
  const badge = initials
    ? `<circle cx="${BADGE}" cy="${BADGE}" r="14" fill="${INK}" stroke="${colour}" stroke-width="3"/>` +
      `<text x="${BADGE}" y="${BADGE + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#f4ede0" font-family="system-ui, sans-serif">${initials}</text>`
    : '';
  return (
    `<svg viewBox="-60 -60 120 120" role="img" aria-label="${escapedHtml(name)}">` +
    effectSvg(look) +
    frameSvg(look, outline) +
    `<defs><clipPath id="${clip}"><polygon points="${inner}"/></clipPath></defs>` +
    `<polygon points="${svgPoints(outline, SCALE * 1.2)}" fill="${INK}" stroke-linejoin="round"/>` +
    `<polygon points="${svgPoints(outline, SCALE * 1.08)}" fill="${colour}" stroke-linejoin="round">${glint}</polygon>` +
    `<polygon points="${inner}" fill="${backdropBase(look)}"/>` +
    backdropSvg(look, outline) +
    (portrait
      ? `<g clip-path="url(#${clip})">${portraitSvg(portraitShapes(portrait), SCALE * PORTRAIT)}</g>`
      : '') +
    `<polygon points="${inner}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
    badge +
    '</svg>'
  );
}

type LookTarget =
  | { readonly kind: 'character'; readonly id: string }
  | { readonly kind: 'monster'; readonly id: string };

function targetOf(state: GameState, target: LookTarget): Character | undefined {
  return target.kind === 'character' ? state.characters[target.id] : state.monsters[target.id];
}

function currentLook(state: GameState, target: LookTarget): CharacterLook {
  const being = targetOf(state, target);
  return target.kind === 'character' ? lookOf(being) : (being?.look ?? FOE_LOOK);
}

function portraitFor(state: GameState, target: LookTarget, look?: CharacterLook): Portrait {
  const shown = look ?? currentLook(state, target);
  const being = targetOf(state, target);
  return target.kind === 'character'
    ? portraitOf(shown, being?.name ?? target.id, false)
    : portraitOf(shown, target.id, true);
}

function mayChange(state: GameState, target: LookTarget): boolean {
  return target.kind === 'character' ? mayRestyle(state, target.id) : state.profile === 'master';
}

function stylesOf(state: GameState, target: LookTarget, kind: LookKind): string[] {
  if (target.kind === 'monster') {
    return allStyles(kind);
  }
  const owned = stylesFor(state, targetOf(state, target), kind);
  if (state.profile !== 'master') {
    return owned;
  }
  const catalogue = Object.values(state.looks)
    .filter((look) => look.kind === kind)
    .map((look) => look.style);
  return [...new Set([...owned, ...catalogue])];
}

function lockedLook(state: GameState, target: LookTarget, kind: LookKind, style: string) {
  if (target.kind !== 'character') {
    return null;
  }
  const owned = stylesFor(state, targetOf(state, target), kind);
  return owned.includes(style)
    ? null
    : (Object.values(state.looks).find((look) => look.kind === kind && look.style === style) ??
        null);
}

export function tokenOf(state: GameState, target: LookTarget): string {
  const being = targetOf(state, target);
  return being ? tokenSvg(currentLook(state, target), being.name, portraitFor(state, target)) : '';
}

export function tokenButton(store: Store, root: HTMLElement, target: LookTarget): HTMLElement {
  const state = store.getState();
  const being = targetOf(state, target);
  const preview = button('look-token', text('look_open'), () => openLookPanel(root, store, target));
  preview.innerHTML = being
    ? tokenSvg(currentLook(state, target), being.name, portraitFor(state, target))
    : '';
  preview.disabled = !mayChange(state, target);
  return preview;
}

function styleName(state: GameState, kind: LookKind, style: string): string {
  const special = Object.values(state.looks).find(
    (look) => look.kind === kind && look.style === style,
  );
  if (special) {
    return special.name;
  }
  const free = kind === 'icon' ? PLAIN_ICONS.find((icon) => icon === style) : undefined;
  if (free) {
    return text(`look_icon_${free}`);
  }
  const plain =
    kind === 'colour' ? PLAIN_COLOUR_NAMES.find((colour) => colour === style) : undefined;
  if (plain) {
    return text(`look_colour_${plain}`);
  }
  if (style === '') {
    return text(
      kind === 'effect'
        ? 'look_effect_none'
        : kind === 'background'
          ? 'look_background_none'
          : 'look_frame_none',
    );
  }
  return styleLabel(kind, style);
}

function openLookPanel(root: HTMLElement, store: Store, target: LookTarget): void {
  const start = targetOf(store.getState(), target);
  if (!start) {
    return;
  }
  let name = start.name;
  let look = currentLook(store.getState(), target);
  const preview = element('div', 'look-panel__preview');
  const heading = element('div', 'look-panel__who');
  const icons = element('div', 'look-panel__grid');
  const colours = element('div', 'look-panel__grid');
  const frames = element('div', 'look-panel__grid');
  const framesField = field(text('look_frame'), frames);
  const effects = element('div', 'look-panel__grid');
  const locked = element('div', 'look-panel__grid');
  const portraitBox = element('div', 'look-panel__portrait');
  const effectsField = field(text('look_effect'), effects);
  const backgrounds = element('div', 'look-panel__grid');
  const backgroundsField = field(text('look_background'), backgrounds);
  const save = () => {
    store.dispatch(
      target.kind === 'character'
        ? { type: 'setLook', character: target.id, name, look }
        : { type: 'setMonsterLook', id: target.id, look },
    );
    render();
  };
  const unlock = (locked: Look | null) => {
    if (locked && target.kind === 'character') {
      store.dispatch({ type: 'grantLook', character: target.id, look: locked.id, owned: true });
    }
  };
  const choices = (
    state: GameState,
    kind: LookKind,
    pressed: string,
    pick: (style: string) => CharacterLook,
  ) =>
    stylesOf(state, target, kind).map((style) => {
      const locked = lockedLook(state, target, kind, style);
      const choice = button('look-panel__choice', styleName(state, kind, style), () => {
        unlock(locked);
        look = pick(style);
        save();
      });
      choice.innerHTML = tokenSvg(pick(style), name, portraitFor(state, target, pick(style)));
      choice.classList.toggle('look-panel__choice--locked', locked !== null);
      choice.setAttribute('aria-pressed', String(pressed === style));
      return choice;
    });
  const render = () => {
    const state = store.getState();
    look = currentLook(state, target);
    const being = targetOf(state, target);
    preview.innerHTML = tokenSvg(look, name, portraitFor(state, target, look));
    const core = being?.core;
    const soul = core?.kind === 'gem' ? state.gems[core.gem]?.name : undefined;
    heading.replaceChildren(
      element('strong', 'look-panel__name', [name]),
      ...(soul ? [element('span', 'field__hint', [soul])] : []),
    );
    icons.replaceChildren(...choices(state, 'icon', look.icon, (icon) => ({ ...look, icon })));
    colours.replaceChildren(
      ...stylesOf(state, target, 'colour').map((colour) => {
        const locked = lockedLook(state, target, 'colour', colour);
        const choice = button('look-panel__swatch', styleName(state, 'colour', colour), () => {
          unlock(locked);
          look = { ...look, colour };
          save();
        });
        choice.classList.toggle('look-panel__choice--locked', locked !== null);
        const tone = lookColour(colour);
        choice.style.setProperty('--swatch', tone?.base ?? '');
        choice.style.setProperty('--shine', tone?.shine ?? tone?.base ?? '');
        choice.classList.toggle('look-panel__swatch--shiny', tone?.shine !== null);
        choice.setAttribute('aria-pressed', String(look.colour === colour));
        return choice;
      }),
    );
    framesField.hidden = stylesOf(state, target, 'frame').length < 2;
    frames.replaceChildren(...choices(state, 'frame', look.frame, (frame) => ({ ...look, frame })));
    effectsField.hidden = stylesOf(state, target, 'effect').length < 2;
    effects.replaceChildren(
      ...choices(state, 'effect', look.effect, (effect) => ({ ...look, effect })),
    );
    backgroundsField.hidden = stylesOf(state, target, 'background').length < 2;
    backgrounds.replaceChildren(
      ...choices(state, 'background', look.background ?? '', (background) => ({
        ...look,
        background,
      })),
    );
    portraitBox.replaceChildren(
      ...portraitFields(
        portraitFor(state, target, look),
        target.kind === 'character' ? (being?.name ?? target.id) : target.id,
        target.kind === 'monster',
        (portrait) => {
          if (target.kind === 'character' && portrait.kind === 'person') {
            for (const part of Object.keys(PERSON_PARTS) as PersonPart[]) {
              if (!faceOptions(state, being, part).includes(portrait[part])) {
                unlock(faceLock(state, being, part, portrait[part]));
              }
            }
          }
          look = { ...look, portrait };
          save();
        },
        (part, option) =>
          target.kind === 'character' ? faceLock(state, being, part, option) : null,
        state.profile === 'master' || target.kind === 'monster',
        (part) =>
          target.kind === 'character' ? faceOptions(state, being, part) : PERSON_PARTS[part],
      ),
    );
    locked.replaceChildren(
      ...(target.kind === 'character'
        ? Object.values(state.looks).map((special) => {
            const has = being?.owned?.includes(special.id) ?? false;
            const toggle = button('look-panel__choice', special.name, () =>
              store.dispatch({
                type: 'grantLook',
                character: target.id,
                look: special.id,
                owned: !has,
              }),
            );
            toggle.innerHTML = lookPreview(special);
            toggle.classList.toggle('look-panel__choice--locked', !has);
            toggle.setAttribute('aria-pressed', String(has));
            return toggle;
          })
        : []),
    );
  };
  const nameInput = textInput(name, LONGEST_NAME, (value) => {
    if (value.trim()) {
      name = value;
      save();
    }
  });
  const initialsInput = textInput(look.initials, MOST_INITIALS, (value) => {
    look = { ...look, initials: cleanInitials(value) };
    save();
  });
  const playerInput = textInput(start.player ?? '', LONGEST_LOGIN, (value) => {
    const login = cleanLogin(value);
    store.dispatch({
      type: 'setPlayer',
      character: target.id,
      player: login === '' ? null : login,
    });
  });
  const sendBack = textButton('text-button', text('creation_send'), () =>
    store.dispatch({ type: 'sendToCreation', character: target.id }),
  );
  sendBack.disabled = start.creating === true || store.getState().creation === null;
  render();
  const unsubscribe = store.subscribe(render);
  const isCharacter = target.kind === 'character';
  openSheet(
    root,
    text('look_title'),
    [
      element('div', 'look-panel__top', [preview, heading]),
      ...(isCharacter ? [field(text('field_name'), nameInput, text('look_name_hint'))] : []),
      field(
        text('look_initials'),
        initialsInput,
        text(isCharacter ? 'look_initials_hint' : 'look_initials_foe_hint'),
      ),
      field(text('portrait_title'), portraitBox, text('portrait_hint')),
      field(text('look_icon'), icons),
      field(text('look_colour'), colours),
      framesField,
      backgroundsField,
      effectsField,
      ...(isCharacter && store.getState().profile === 'master'
        ? [
            field(text('look_player'), playerInput, text('look_player_hint')),
            field(text('creation_send'), sendBack, text('creation_send_hint')),
            field(text('look_grant_title'), locked, text('look_grant_panel_hint')),
          ]
        : []),
    ],
    unsubscribe,
  );
}

export function styleLabel(kind: LookKind, style: string): string {
  switch (kind) {
    case 'icon': {
      const plain = PLAIN_ICONS.find((each) => each === style);
      if (plain) {
        return text(`look_icon_${plain}`);
      }
      const found = SPECIAL_ICONS.find((each) => each === style);
      return found ? text(`look_style_icon_${found}`) : style;
    }
    case 'colour': {
      const plain = PLAIN_COLOUR_NAMES.find((each) => each === style);
      if (plain) {
        return text(`look_colour_${plain}`);
      }
      const found = SPECIAL_COLOUR_NAMES.find((each) => each === style);
      return found ? text(`look_style_colour_${found}`) : style;
    }
    case 'frame': {
      const found = SPECIAL_STYLES.frame.find((each) => each === style);
      return found ? text(`look_style_frame_${found}`) : style;
    }
    case 'effect': {
      const found = SPECIAL_STYLES.effect.find((each) => each === style);
      return found ? text(`look_style_effect_${found}`) : style;
    }
    case 'face': {
      const face = faceOf(style);
      return face
        ? `${text(`portrait_${face.part}` as TextKey)}: ${text(`portrait_${face.part}_${face.option}` as TextKey)}`
        : style;
    }
    case 'background': {
      const found = SPECIAL_STYLES.background.find((each) => each === style);
      return found ? text(`look_style_background_${found}`) : style;
    }
    case 'room':
      return roomStyleName(style);
  }
}
