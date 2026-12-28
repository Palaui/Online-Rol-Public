import { text } from '../content/text/texts.ts';
import { rationTrade } from '../core/food/rations.ts';
import type { Store } from '../core/state/store.ts';
import { innSleep, innSleepPrice, WAKE_HOUR } from '../core/world/innSleep.ts';
import { rumourOffered } from '../core/world/night.ts';
import { innkeeperWithin, WAIT_HOURS } from '../core/world/tavernWait.ts';
import { twoDigits } from '../core/world/travelTime.ts';
import { blockedBecause, textButton } from './dom.ts';
import { PROBLEM_KEYS } from './shopPanel.ts';

export function waitOptions(store: Store, character: string, person: string): HTMLElement[] {
  if (!innkeeperWithin(store.getState(), character, person)) {
    return [];
  }
  return WAIT_HOURS.map((hour) =>
    textButton('text-button dialogue__option', text('wait_until', { hour: twoDigits(hour) }), () =>
      store.dispatch({ type: 'waitUntil', character, person, hour }),
    ),
  );
}

export function sleepOption(store: Store, character: string, person: string): HTMLElement[] {
  const state = store.getState();
  const trade = innSleep(state, { type: 'sleepAtInn', character, person });
  if (!trade) {
    return [];
  }
  const price = innSleepPrice(state);
  const paid = 'bank' in trade;
  const sleep = textButton(
    'text-button dialogue__option',
    text(paid ? 'inn_sleep' : 'inn_sleep_short', { hour: twoDigits(WAKE_HOUR), price }),
    () => store.dispatch({ type: 'sleepAtInn', character, person }),
  );
  sleep.disabled = !paid;
  return [sleep];
}

export function rationOption(store: Store, character: string, person: string): HTMLElement[] {
  const trade = rationTrade(store.getState(), character, person);
  if (!trade) {
    return [];
  }
  const buyOne = textButton('text-button dialogue__option', text('inn_ration'), () =>
    store.dispatch({ type: 'buyRation', character, person }),
  );
  return [blockedBecause(buyOne, 'problem' in trade ? text(PROBLEM_KEYS[trade.problem]) : null)];
}

export function rumourOption(store: Store, character: string, person: string): HTMLElement[] {
  if (!rumourOffered(store.getState(), character, person)) {
    return [];
  }
  return [
    textButton('text-button dialogue__option', text('night_rumour_ask'), () =>
      store.dispatch({ type: 'nightRumour', character, person, pick: Math.random() }),
    ),
  ];
}
