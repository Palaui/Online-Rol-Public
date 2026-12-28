import { text } from '../content/text/texts.ts';
import { isLogin } from '../core/character/player.ts';
import {
  type CampaignLobby,
  type CampaignSetup,
  type CampaignSummary,
  campaignName,
  LONGEST_CAMPAIGN_NAME,
  MAIN_CAMPAIGN,
  MOST_SOLO_CHARACTERS,
} from '../core/online/lobby.ts';
import { PLAY_MODES } from '../core/state/playMode.ts';
import { button, element, textButton } from './dom.ts';
import { field, textInput } from './formControls.ts';
import { modeName } from './startMenu.ts';

const LOGINS_LIST = 'campaign-logins';
const COPIES_SHOWN = 40;
const STAMP = /^(.*)-(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/;

function copyLabel(copy: string): string {
  const parts = STAMP.exec(copy);
  if (!parts) {
    return copy;
  }
  const [, kind, year, month, day, hour, minute] = parts;
  const at = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)),
  ).toLocaleString('ca', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  if (kind === 'campaign') {
    return at;
  }
  return `${at} · ${text(kind === 'restarted' ? 'campaigns_copy_restarted' : 'campaigns_copy_replaced')}`;
}

function copiesSection(lobby: CampaignLobby, campaign: CampaignSummary): HTMLElement {
  const copies = lobby.copies(campaign.id);
  const body =
    copies === null
      ? [
          element('div', 'campaigns__actions', [
            textButton('text-button', text('campaigns_copies_show'), () =>
              lobby.askCopies(campaign.id),
            ),
          ]),
        ]
      : copies.length === 0
        ? [element('p', 'field__hint', [text('campaigns_copies_none')])]
        : [
            element(
              'div',
              'campaigns__players',
              copies
                .slice(0, COPIES_SHOWN)
                .map((copy) =>
                  element('div', 'campaigns__player', [
                    element('strong', 'campaigns__player-name', [copyLabel(copy)]),
                    sureButton(text('campaigns_copy_back'), text('campaigns_copy_back_sure'), () =>
                      lobby.restoreCopy(campaign.id, copy),
                    ),
                  ]),
                ),
            ),
          ];
  return element('section', 'section', [
    element('header', 'section__header', [element('h2', '', [text('campaigns_copies')])]),
    ...body,
    element('p', 'field__hint', [text('campaigns_copies_hint')]),
  ]);
}

function playersLine(campaign: CampaignSummary): string {
  if (campaign.players.length === 0) {
    return text('campaigns_no_players');
  }
  return campaign.players.map((player) => player.login).join(', ');
}

function campaignRow(lobby: CampaignLobby, campaign: CampaignSummary, open: () => void) {
  const current = lobby.current()?.id === campaign.id;
  const row = button(
    `catalogue__entry${current ? ' catalogue__entry--current' : ''}`,
    current ? text('campaigns_current', { name: campaign.name }) : campaign.name,
    open,
  );
  row.append(
    element('span', 'catalogue__icon', [current ? '▶' : '📖']),
    element('span', 'catalogue__text', [
      element('strong', '', [campaign.name]),
      element('small', '', [playersLine(campaign)]),
    ]),
  );
  return row;
}

type Drafts = Map<string, string>;

const MODE_DRAFT = 'new-mode';
const COUNT_DRAFT = 'new-count';

function setupOf(drafts: Drafts): CampaignSetup {
  const mode = drafts.get(MODE_DRAFT) === 'videogame' ? 'videogame' : 'role';
  const characters = Number(drafts.get(COUNT_DRAFT) ?? MOST_SOLO_CHARACTERS);
  return { mode, characters: mode === 'videogame' ? characters : 1 };
}

function setupChoices(drafts: Drafts, repaint: () => void): HTMLElement[] {
  const setup = setupOf(drafts);
  const pick = (label: string, pressed: boolean, onPick: () => void) => {
    const choice = textButton('text-button', label, () => {
      onPick();
      repaint();
    });
    choice.setAttribute('aria-pressed', String(pressed));
    return choice;
  };
  const modes = PLAY_MODES.map((mode) =>
    pick(modeName(mode), setup.mode === mode, () => drafts.set(MODE_DRAFT, mode)),
  );
  const counts = Array.from({ length: MOST_SOLO_CHARACTERS }, (_, index) => index + 1).map(
    (count) =>
      pick(String(count), setup.characters === count, () => drafts.set(COUNT_DRAFT, String(count))),
  );
  return [
    field(text('campaigns_new_mode'), element('div', 'party__tools', modes)),
    ...(setup.mode === 'videogame'
      ? [
          field(text('campaigns_new_characters'), element('div', 'party__tools', counts)),
          element('p', 'field__hint', [text('campaigns_new_solo_hint')]),
        ]
      : []),
  ];
}

function withPlaceholder(form: HTMLElement, words: string): HTMLElement {
  form.querySelector('input')?.setAttribute('placeholder', words);
  return form;
}

function inputForm(
  drafts: Drafts,
  key: string,
  label: string,
  start: string,
  act: string,
  longest: number,
  fits: (value: string) => string | null,
  onDone: (value: string) => void,
  list?: string,
) {
  let value = drafts.get(key) ?? start;
  const go = textButton('text-button text-button--primary', act, () => {
    const fitting = fits(value);
    if (fitting) {
      drafts.delete(key);
      onDone(fitting);
    }
  });
  const input = textInput(value, longest, (typed) => {
    value = typed;
    drafts.set(key, typed);
    go.disabled = fits(typed) === null;
  });
  input.setAttribute('aria-label', label);
  if (list) {
    input.setAttribute('list', list);
    input.setAttribute('autocapitalize', 'none');
  }
  go.disabled = fits(value) === null;
  return field(label, element('div', 'campaigns__form', [input, go]));
}

const loginFits = (value: string) => {
  const login = value.trim().toLowerCase();
  return isLogin(login) ? login : null;
};

function sureButton(label: string, sure: string, onSure: () => void): HTMLElement {
  const press = textButton('text-button text-button--danger', label, () => {
    if (press.dataset.sure !== 'yes') {
      press.dataset.sure = 'yes';
      press.textContent = sure;
      press.setAttribute('aria-label', sure);
      return;
    }
    onSure();
  });
  return press;
}

function knownLogins(lobby: CampaignLobby): HTMLElement {
  const logins = new Set(
    lobby
      .all()
      .flatMap((campaign) => [
        ...campaign.players.map((player) => player.login),
        ...campaign.characters.flatMap((member) => (member.player ? [member.player] : [])),
      ]),
  );
  const list = element('datalist', '');
  list.id = LOGINS_LIST;
  list.append(
    ...[...logins].sort().map((login) => {
      const option = element('option', '');
      option.value = login;
      return option;
    }),
  );
  return list;
}

function detail(lobby: CampaignLobby, drafts: Drafts, campaign: CampaignSummary, back: () => void) {
  const current = lobby.current()?.id === campaign.id;
  const players = campaign.players.map((player) =>
    element('div', 'campaigns__player', [
      element('strong', 'campaigns__player-name', [
        player.character
          ? text('campaigns_player', { login: player.login, name: player.character })
          : player.login,
      ]),
      textButton('text-button text-button--danger', text('campaigns_player_remove'), () =>
        lobby.assign(player.login, null),
      ),
    ]),
  );
  return [
    element('div', 'campaigns__actions', [textButton('text-button', text('campaigns_back'), back)]),
    element('section', `section${current ? ' campaign--current' : ''}`, [
      element('header', 'section__header', [element('h2', '', [campaign.name])]),
      current
        ? element('p', 'field__hint', [text('campaigns_playing_here')])
        : element('div', 'campaigns__actions', [
            textButton('text-button text-button--primary', text('campaigns_join'), () =>
              lobby.join(campaign.id),
            ),
          ]),
      inputForm(
        drafts,
        `rename:${campaign.id}`,
        text('campaigns_rename'),
        campaign.name,
        text('campaigns_rename_go'),
        LONGEST_CAMPAIGN_NAME,
        campaignName,
        (name) => lobby.rename(campaign.id, name),
      ),
    ]),
    element('section', 'section', [
      element('header', 'section__header', [element('h2', '', [text('campaigns_players')])]),
      players.length > 0
        ? element('div', 'campaigns__players', players)
        : element('p', 'field__hint', [text('campaigns_no_players')]),
      inputForm(
        drafts,
        `player:${campaign.id}`,
        text('campaigns_player_add'),
        '',
        text('campaigns_player_add_go'),
        32,
        loginFits,
        (login) => lobby.assign(login, campaign.id),
        LOGINS_LIST,
      ),
      knownLogins(lobby),
      element('p', 'field__hint', [text('campaigns_players_hint')]),
    ]),
    copiesSection(lobby, campaign),
    element('section', 'section', [
      element('div', 'campaigns__actions', [
        sureButton(text('campaigns_restart'), text('campaigns_restart_sure'), () =>
          lobby.restart(campaign.id),
        ),
      ]),
      element('p', 'field__hint', [text('campaigns_restart_hint')]),
      ...(campaign.id === MAIN_CAMPAIGN
        ? []
        : [
            element('div', 'campaigns__actions', [
              sureButton(text('campaigns_delete'), text('campaigns_delete_sure'), () => {
                lobby.remove(campaign.id);
                back();
              }),
            ]),
            element('p', 'field__hint', [text('campaigns_delete_hint')]),
          ]),
    ]),
  ];
}

interface CampaignsPage {
  readonly element: HTMLElement;
  refresh(): void;
}

export function createCampaignsPage(lobby: CampaignLobby): CampaignsPage {
  const page = element('div', 'campaigns');
  let open: string | null = null;
  const drafts: Drafts = new Map();
  const show = (campaign: string | null) => {
    open = campaign;
    refresh();
    page.closest('.sheet')?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };
  const paint = () => {
    const shown = open === null ? undefined : lobby.all().find((each) => each.id === open);
    if (shown) {
      page.replaceChildren(...detail(lobby, drafts, shown, () => show(null)));
      return;
    }
    open = null;
    const current = lobby.current();
    page.replaceChildren(
      element('section', 'section', [
        element('p', 'field__hint', [
          current ? text('settings_campaign_now', { name: current.name }) : '',
          ' ',
          text('campaigns_hint'),
        ]),
        element(
          'div',
          'catalogue__list',
          lobby.all().map((campaign) => campaignRow(lobby, campaign, () => show(campaign.id))),
        ),
      ]),
      element('section', 'section', [
        withPlaceholder(
          inputForm(
            drafts,
            'new',
            text('campaigns_new'),
            '',
            text('campaigns_new_go'),
            LONGEST_CAMPAIGN_NAME,
            campaignName,
            (name) => lobby.create(name, setupOf(drafts)),
          ),
          text('campaigns_new_placeholder'),
        ),
        ...setupChoices(drafts, paint),
        element('p', 'field__hint', [text('campaigns_new_hint')]),
      ]),
    );
  };
  const refresh = () => {
    const focused =
      document.activeElement instanceof HTMLInputElement && page.contains(document.activeElement)
        ? document.activeElement.getAttribute('aria-label')
        : null;
    paint();
    if (focused) {
      [...page.querySelectorAll('input')]
        .find((input) => input.getAttribute('aria-label') === focused)
        ?.focus();
    }
  };
  refresh();
  return { element: page, refresh };
}
