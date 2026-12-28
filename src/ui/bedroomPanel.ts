import { text } from '../content/text/texts.ts';
import { BEDROOMS } from '../core/home/bedroomRoles.ts';
import { mayRestyle, ownerOf, roomStyleOf, roomStylesUnlocked } from '../core/home/bedrooms.ts';
import { craftDust, craftProblem } from '../core/home/jewellery.ts';
import { RESTED_BONUS, ROOM_STYLES } from '../core/home/roomStyles.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { field, selectList } from './formControls.ts';
import {
  type DetailRow,
  detailActions,
  detailHero,
  detailSection,
  openListDetail,
} from './listDetail.ts';
import { whereFrom } from './lookEntries.ts';
import { statLabel } from './piecePresenter.ts';
import { rarityColor, rarityLabel } from './rarityColors.ts';
import { roomStyleIcon, roomStyleName } from './roomStyleNames.ts';
import { dustText } from './workTable.ts';

function styleRow(store: Store, state: GameState, owner: string | null, style: string): DetailRow {
  const rarity = ROOM_STYLES[style]?.rarity ?? 0;
  const unlocked = style === '' || roomStylesUnlocked(state).includes(style);
  const wearing = roomStyleOf(state, owner) === style;
  const row = {
    id: `room:${style}`,
    icon: roomStyleIcon(style),
    tint: rarityColor(rarity),
    title: roomStyleName(style),
  };
  const kind = rarityLabel(text('look_kind_room'), rarity);
  const may = owner !== null && mayRestyle(state, owner, style);
  const go = textButton('text-button text-button--primary', text('room_use'), () => {
    if (owner) {
      store.dispatch({ type: 'setRoomStyle', character: owner, style });
    }
  });
  go.disabled = !may || wearing;
  const resting = ROOM_STYLES[style]?.rested;
  const rest = [
    detailSection(text('room_rested'), [
      element('p', '', [
        resting
          ? text('room_rested_gives', { stat: statLabel(resting), value: RESTED_BONUS })
          : text('room_rested_none'),
      ]),
    ]),
  ];
  const look = Object.values(state.looks).find(
    (each) => each.kind === 'room' && each.style === style,
  );
  const makeable = !unlocked && owner !== null && look?.craft !== undefined;
  const make =
    makeable && look
      ? [
          textButton(
            'text-button text-button--primary',
            text('room_make', { dust: dustText(craftDust(look)) }),
            () => store.dispatch({ type: 'craftLook', character: owner, look: look.id }),
          ),
        ]
      : [];
  for (const each of make) {
    each.disabled = look !== undefined && craftProblem(state, owner ?? '', look.id) !== null;
  }
  const how =
    !unlocked && look
      ? [
          detailSection(
            text('room_how'),
            whereFrom(state, look).map((line) => element('p', '', [line])),
          ),
        ]
      : [];
  const note = wearing
    ? text('room_wearing')
    : !unlocked
      ? text('room_locked')
      : may
        ? ''
        : text('room_not_yours');
  return {
    ...row,
    subtitle: kind,
    ...(wearing ? { mark: '✓' } : {}),
    ...(unlocked ? {} : { dim: true }),
    detail: () => [detailHero(row, kind), ...rest, ...how, detailActions([...make, go], note)],
  };
}

function ownerField(store: Store, state: GameState, bedroom: number): HTMLElement {
  const owner = ownerOf(state, bedroom);
  const options = Object.values(state.characters).map((each) => ({
    value: each.id,
    label: each.name,
  }));
  return field(
    text('room_owner'),
    selectList(text('room_owner'), options, owner ?? '', (character) =>
      store.dispatch({ type: 'setBedroom', character, bedroom }),
    ),
  );
}

export function openBedroom(root: HTMLElement, store: Store, bedroom: number): void {
  openListDetail(root, store, 'bedroom-panel', (state) => {
    if (bedroom < 1 || bedroom > BEDROOMS) {
      return null;
    }
    const owner = ownerOf(state, bedroom);
    const name = owner ? (state.characters[owner]?.name ?? '?') : '';
    const styles = ['', ...Object.keys(ROOM_STYLES)];
    return {
      title: `🛏️ ${owner ? text('room_of', { name }) : text('room_empty')}`,
      head: [
        element('p', 'home-book__intro', [text('room_intro')]),
        ...(state.profile === 'master' ? [ownerField(store, state, bedroom)] : []),
      ],
      rows: styles.map((style) => styleRow(store, state, owner, style)),
      empty: '',
    };
  });
}
