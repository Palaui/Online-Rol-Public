import { type LogEntry, newEntries } from '../core/log/gameLog.ts';
import type { Brush, SoundLevel } from '../core/map/brush.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { sunlightAt } from '../core/world/sun.ts';
import { SILENCE } from '../platform/ambientVoices.ts';
import type { Mood, Sample, SoundPlayer } from '../platform/audio.ts';
import { ambienceFor, sameAmbience } from './ambience.ts';

const VOLUMES: Readonly<Record<SoundLevel, number>> = { off: 0, soft: 0.5, full: 1 };
const STEPS = 6;
const STEP_MILLISECONDS = 190;
const NIGHT_FROM = 0.5;

export function moodOf(state: GameState): Mood {
  if (state.fight) {
    return state.fight.exploring ? 'explore' : 'fight';
  }
  return sunlightAt(state.journey.time).night > NIGHT_FROM ? 'night' : 'day';
}

const KIND_SAMPLES: Readonly<Partial<Record<LogEntry['kind'], Sample>>> = {
  chest_opened: 'chest',
  secret_found: 'secret',
  book_read: 'page',
  mark_read: 'page',
  quest_taken: 'quest',
  quest_done: 'quest-done',
  reward_taken: 'coins',
  bought: 'coins',
  sold: 'coins',
  loot: 'coins',
};

const ATTACK_SAMPLES: readonly Sample[] = ['blade', 'bow', 'blunt', 'magic', 'heal'];

const ATTACK_KINDS: readonly LogEntry['kind'][] = [
  'attack',
  'attack_precise',
  'attack_unseen',
  'attack_hit',
  'attack_miss',
  'attack_precise_hit',
  'attack_precise_miss',
];

export function sampleOf(entry: LogEntry): Sample | null {
  if (ATTACK_KINDS.includes(entry.kind)) {
    const sound = entry.params.sound;
    return ATTACK_SAMPLES.find((each) => each === sound) ?? null;
  }
  return KIND_SAMPLES[entry.kind] ?? null;
}

export function attachSoundscape(store: Store, brush: Brush, player: SoundPlayer): void {
  let place = store.getState().journey.place;
  let strikes = brush.get().strike.count;
  let log = store.getState().log;
  let heard = SILENCE;
  const follow = () => {
    const state = store.getState();
    player.setMood(moodOf(state));
    const around = ambienceFor(state, state.selected);
    if (!sameAmbience(around, heard)) {
      heard = around;
      player.setAmbience(around);
    }
    if (state.log !== log) {
      const fresh = newEntries(log, state.log);
      log = state.log;
      const sounds = new Set(fresh.flatMap((entry) => sampleOf(entry) ?? []));
      for (const sound of sounds) {
        player.playSample(sound);
      }
    }
    if (state.journey.place !== place) {
      const moved = place !== null && state.journey.place !== null;
      place = state.journey.place;
      if (moved) {
        for (let step = 0; step < STEPS; step += 1) {
          window.setTimeout(() => player.play('step'), step * STEP_MILLISECONDS);
        }
      }
    }
  };
  const listen = () => {
    const tools = brush.get();
    player.setVolume(VOLUMES[tools.sound]);
    if (tools.strike.count !== strikes) {
      strikes = tools.strike.count;
      const { targets, misses } = tools.strike;
      player.play(targets.length > 0 && misses.length < targets.length ? 'hit' : 'miss');
    }
  };
  store.subscribe(follow);
  brush.subscribe(listen);
  follow();
  listen();
}
