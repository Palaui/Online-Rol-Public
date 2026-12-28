import { text } from '../content/text/texts.ts';
import { nextUpgrade } from '../core/home/home.ts';
import { HOME_ROOMS, homeLevel, ROOM_LEVELS } from '../core/home/homeLevels.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { field, selectList } from './formControls.ts';
import { ROOM_ICONS } from './homeBook.ts';

export function homeSection(store: Store, state: GameState): HTMLElement {
  return element('section', 'section master-home', [
    element('header', 'section__header', [element('h2', 'section__title', [text('home_section')])]),
    element('p', 'field__hint', [text('home_section_hint')]),
    ...HOME_ROOMS.map((room) => {
      const upgrade = nextUpgrade(state, room);
      const name = `${ROOM_ICONS[room]} ${text(`home_room_${room}`)}`;
      return field(
        name,
        element('div', 'master-home__row', [
          selectList(
            name,
            Array.from({ length: ROOM_LEVELS[room] + 1 }, (_, level) => ({
              value: String(level),
              label: text('home_level', { level, top: ROOM_LEVELS[room] }),
            })),
            String(homeLevel(state, room)),
            (chosen) => store.dispatch({ type: 'setHomeLevel', room, level: Number(chosen) }),
          ),
          ...(upgrade && !upgrade.earned
            ? [
                textButton(
                  'text-button master-home__give',
                  text('home_give', { level: upgrade.level }),
                  () => store.dispatch({ type: 'earnHome', room, level: upgrade.level }),
                ),
              ]
            : upgrade
              ? [element('span', 'field__hint', [text('home_earned')])]
              : []),
        ]),
      );
    }),
  ]);
}
