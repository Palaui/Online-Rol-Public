import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { moodOf, sampleOf } from '../../src/app/soundscape.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { LogEntry } from '../../src/core/log/gameLog.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { MINUTES_PER_HOUR } from '../../src/core/world/travelTime.ts';
import { SAMPLES, sampleUrl } from '../../src/platform/audio.ts';
import { arena } from '../core/fight/arena.ts';
import { HERO } from '../core/state/testCampaign.ts';

describe('the music follows the game (Audio 2.1)', () => {
  it('plays the day, the night, an exploration and a fight', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    expect(moodOf(state)).toBe('day');
    expect(moodOf({ ...state, journey: { ...state.journey, time: 23 * MINUTES_PER_HOUR } })).toBe(
      'night',
    );
    const start = (exploring: boolean) =>
      reduce(state, {
        type: 'startFight',
        map: 'map_goat_meadow',
        characters: Object.keys(state.characters),
        monsters: [],
        exploring,
      });
    expect(moodOf(start(true))).toBe('explore');
    expect(moodOf(start(false))).toBe('fight');
  });
});

describe('sound effects (Audio 2.1, answer 395 A)', () => {
  it('play from what the log writes, so every player hears them', () => {
    const entry = (kind: LogEntry['kind'], params: LogEntry['params'] = {}): LogEntry => ({
      time: 0,
      kind,
      params,
    });
    expect(sampleOf(entry('chest_opened'))).toBe('chest');
    expect(sampleOf(entry('secret_found'))).toBe('secret');
    expect(sampleOf(entry('book_read'))).toBe('page');
    expect(sampleOf(entry('quest_taken'))).toBe('quest');
    expect(sampleOf(entry('attack', { sound: 'bow' }))).toBe('bow');
    expect(sampleOf(entry('attack', { sound: 'nothing' }))).toBeNull();
    expect(sampleOf(entry('travel'))).toBeNull();
  });

  it('are small files kept beside the game', () => {
    for (const sample of SAMPLES) {
      const file = join('public', sampleUrl(sample));
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size).toBeLessThan(40_000);
    }
  });

  it('tell a blade from a bow in the log of an attack', () => {
    const state = arena();
    const fighting = [
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
      },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 1, y: 0 }, free: true },
      { type: 'rollInitiative', faces: { fighter_1: 20, fighter_2: 1 }, at: 1, reason: '' },
      {
        type: 'attack',
        fighter: 'fighter_1',
        choice: { kind: 'weapon', weapon: 0, skill: null },
        target: { x: 1, y: 0 },
        face: 20,
        at: 2,
        reason: '',
      },
    ] as const satisfies readonly Action[];
    const done = fighting.reduce<GameState>((now, action) => reduce(now, action), state);
    expect(done.log.find((line) => line.kind.startsWith('attack'))?.params.sound).toBe('blade');
  });
});
