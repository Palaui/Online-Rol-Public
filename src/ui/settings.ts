import { text } from '../content/text/texts.ts';
import {
  type Brush,
  SOUND_LEVELS,
  type SoundLevel,
  TEXT_SCALES,
  TEXT_SIZES,
} from '../core/map/brush.ts';
import { LONGEST_REPORT } from '../core/online/protocol.ts';
import type { Profile } from '../core/state/gameState.ts';
import { mayChangeMode, PLAY_MODES, type PlayMode } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { logOut } from '../platform/logOut.ts';
import { openCredits } from './credits.ts';
import { button, element, textButton } from './dom.ts';
import { modeName, openStartMenu } from './startMenu.ts';

const SOUND_MARKS: Readonly<Record<SoundLevel, string>> = {
  off: '🔇',
  soft: '🔉',
  full: '🔊',
};

const MODE_MARKS: Readonly<Record<PlayMode, string>> = {
  role: '🎭',
  videogame: '🎮',
};

const PROFILES: readonly Profile[] = ['master', 'player'];

const PROFILE_MARKS: Readonly<Record<Profile, string>> = {
  master: '👑',
  player: '🧑',
};

function card(mark: string, title: string, ...body: HTMLElement[]): HTMLElement {
  return element('section', 'settings__card', [
    element('h3', 'settings__title', [
      element('span', 'settings__mark', [mark]),
      element('span', '', [title]),
    ]),
    ...body,
  ]);
}

function hint(words: string): HTMLElement {
  return element('p', 'settings__hint', [words]);
}

interface Shown {
  readonly mark: HTMLElement;
  readonly name: string;
  readonly about?: string;
}

function optionTiles<T extends string>(
  options: readonly T[],
  selected: T,
  show: (value: T) => Shown,
  onChoose: (value: T) => void,
  kind: 'tiles' | 'segments' = 'tiles',
): HTMLElement {
  const tiles = options.map((value) => {
    const shown = show(value);
    const tile = button(`settings__option settings__option--${kind}`, shown.name, () => {
      for (const each of tiles) {
        each.setAttribute('aria-pressed', String(each === tile));
      }
      onChoose(value);
    });
    tile.append(
      shown.mark,
      element('span', 'settings__option-text', [
        element('strong', '', [shown.name]),
        ...(shown.about ? [element('small', '', [shown.about])] : []),
      ]),
    );
    tile.setAttribute('aria-pressed', String(value === selected));
    return tile;
  });
  return element('div', `settings__options settings__options--${kind}`, tiles);
}

function sessionCard(store: Store): HTMLElement[] {
  const seat = store.seat;
  if (!seat) {
    return [];
  }
  const master = seat.role === 'master';
  return [
    card(
      '👤',
      text('settings_session'),
      element('div', 'settings__who', [
        element('span', `settings__avatar${master ? ' settings__avatar--master' : ''}`, [
          master ? '👑' : seat.login.charAt(0).toUpperCase(),
        ]),
        element('span', 'settings__who-text', [
          element('strong', '', [seat.login]),
          element('small', '', [text(master ? 'settings_role_master' : 'settings_role_player')]),
        ]),
        textButton('text-button text-button--danger', text('settings_log_out'), () => logOut()),
      ]),
      hint(text('settings_log_out_hint')),
    ),
  ];
}

function profileCards(store: Store): HTMLElement[] {
  const state = store.getState();
  const shown = store.seat ? store.seat.role === 'master' : state.playMode !== 'videogame';
  if (!shown) {
    return [];
  }
  return [
    card(
      '👁',
      text('settings_profile'),
      optionTiles(
        PROFILES,
        state.profile,
        (profile) => ({
          mark: element('span', 'settings__icon', [PROFILE_MARKS[profile]]),
          name: text(profile === 'master' ? 'profile_master' : 'profile_player'),
        }),
        (profile) => store.dispatch({ type: 'setProfile', profile }),
        'segments',
      ),
      hint(text('settings_profile_hint')),
    ),
  ];
}

function soundCard(brush: Brush): HTMLElement {
  return card(
    '🎵',
    text('settings_sound'),
    optionTiles(
      SOUND_LEVELS,
      brush.get().sound,
      (level) => ({
        mark: element('span', 'settings__icon', [SOUND_MARKS[level]]),
        name: text(`sound_${level}`),
      }),
      (sound) => brush.set({ sound }),
      'segments',
    ),
    hint(text('settings_sound_hint')),
  );
}

function textSizeCard(brush: Brush): HTMLElement {
  return card(
    '🔠',
    text('settings_text_size'),
    optionTiles(
      TEXT_SIZES,
      brush.get().textSize,
      (size) => {
        const mark = element('span', 'settings__icon', ['A']);
        mark.style.fontSize = `${Math.round(18 * TEXT_SCALES[size])}px`;
        return { mark, name: text(`text_size_${size}`) };
      },
      (textSize) => brush.set({ textSize }),
      'segments',
    ),
    hint(text('settings_text_size_hint')),
  );
}

function gameCards(root: HTMLElement, store: Store): HTMLElement[] {
  const state = store.getState();
  const changesMode = store.seat ? store.seat.role === 'master' : mayChangeMode(state);
  if (!changesMode) {
    return [];
  }
  const modes = card(
    '🎲',
    text(store.seat ? 'mode_title_campaign' : 'mode_title'),
    optionTiles(
      PLAY_MODES,
      state.playMode,
      (mode) => ({
        mark: element('span', 'settings__icon', [MODE_MARKS[mode]]),
        name: modeName(mode),
        about: text(store.seat ? `mode_online_${mode}` : `mode_about_${mode}`),
      }),
      (mode) => store.dispatch({ type: 'setPlayMode', mode }),
    ),
  );
  if (store.seat) {
    return [modes];
  }
  const start = textButton('text-button text-button--danger', text('new_game'), () => {
    if (start.dataset.sure !== 'yes') {
      start.dataset.sure = 'yes';
      start.textContent = text('new_game_sure');
      start.setAttribute('aria-label', text('new_game_sure'));
      return;
    }
    openStartMenu(root, store);
  });
  return [
    modes,
    element('section', 'settings__card settings__card--danger', [
      element('h3', 'settings__title', [
        element('span', 'settings__mark', ['⚠']),
        element('span', '', [text('new_game_title')]),
      ]),
      hint(text('new_game_hint')),
      element('div', 'settings__actions', [start]),
    ]),
  ];
}

function reportCard(store: Store): HTMLElement[] {
  const report = store.report;
  if (!report) {
    return [];
  }
  const words = element('textarea', 'input input--area');
  words.maxLength = LONGEST_REPORT;
  words.rows = 4;
  words.placeholder = text('settings_report_placeholder');
  words.setAttribute('aria-label', text('settings_report'));
  const said = hint(text('settings_report_hint'));
  const send = textButton('text-button text-button--primary', text('settings_report_send'), () => {
    const written = words.value.trim();
    if (written.length === 0) {
      words.focus();
      return;
    }
    send.disabled = true;
    report(written).then(
      () => {
        words.value = '';
        send.disabled = false;
        said.textContent = text('settings_report_sent');
      },
      () => {
        send.disabled = false;
        said.textContent = text('settings_report_failed');
      },
    );
  });
  return [
    card('🐞', text('settings_report'), words, element('div', 'settings__actions', [send]), said),
  ];
}

export function renderOptionsPage(root: HTMLElement, store: Store, brush: Brush): HTMLElement {
  return element('div', 'settings', [
    ...sessionCard(store),
    ...profileCards(store),
    ...gameCards(root, store),
    soundCard(brush),
    textSizeCard(brush),
    ...reportCard(store),
    card(
      '💡',
      text('settings_hints'),
      textButton('text-button', text('settings_hints_again'), () => brush.set({ hintsSeen: [] })),
      hint(text('settings_hints_hint')),
    ),
    card(
      '📜',
      text('credits_title'),
      textButton('text-button', text('credits_open'), () => openCredits(root)),
    ),
  ]);
}
