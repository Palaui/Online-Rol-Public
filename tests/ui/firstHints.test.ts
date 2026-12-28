import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { Fight } from '../../src/core/fight/fight.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { type HintView, hintDue } from '../../src/ui/firstHints.ts';
import { startedCampaign } from '../content/startingParty.ts';

const NOTHING: HintView = { world: false, local: false, sheet: false, book: false };
const player: GameState = { ...sampleCampaign(), profile: 'player', playMode: 'videogame' };

describe('first-time hints (answer 617 A)', () => {
  it('shows each hint the first time its screen opens, one at a time', () => {
    expect(hintDue(player, NOTHING, [])).toBeNull();
    expect(hintDue(player, { ...NOTHING, world: true }, [])).toBe('world');
    expect(hintDue(player, { ...NOTHING, world: true }, ['world'])).toBeNull();
    expect(hintDue(player, { ...NOTHING, sheet: true }, ['world'])).toBe('sheet');
    expect(hintDue(player, { ...NOTHING, book: true }, [])).toBe('book');
  });

  it('puts what was found first, and never bothers the master who leads a role table', () => {
    const found = { ...player, spoils: [{ kind: 'gem' as const, gem: 'gem_money_copper' }] };
    expect(hintDue(found as GameState, { ...NOTHING, world: true }, [])).toBe('found');
    const master: GameState = { ...player, profile: 'master', playMode: 'role' };
    expect(hintDue(master, { ...NOTHING, world: true }, [])).toBeNull();
  });
});

describe('the first time the party leaves a place unfinished (answer 734 B)', () => {
  it('says its foes will be back, once, and not when nothing is left standing', () => {
    const started = reduce(
      { ...startedCampaign(), profile: 'master' as const, playMode: 'videogame' as const },
      {
        type: 'startFight',
        map: 'map_black_spring',
        characters: ['character_nil'],
        monsters: [],
        exploring: true,
      },
    );
    const fight = started.fight as Fight;
    const leaving: GameState = {
      ...started,
      profile: 'player',
      fight: { ...fight, leaving: { by: 'character_nil', votes: {} } },
    };
    const local = { ...NOTHING, local: true };
    expect(hintDue(leaving, local, ['explore'])).toBe('leave');
    expect(hintDue(leaving, local, ['explore', 'leave'])).toBeNull();
    const cleared: GameState = {
      ...leaving,
      fight: {
        ...(leaving.fight as Fight),
        fighters: (leaving.fight as Fight).fighters.filter((each) => each.side === 'party'),
      },
    };
    expect(hintDue(cleared, local, ['explore'])).toBeNull();
  });
});

describe('the first dungeon rest room (Marc, after the videogame playtest)', () => {
  it('is explained the first time the party stands in one', () => {
    const base = {
      ...startedCampaign(),
      profile: 'master' as const,
      playMode: 'videogame' as const,
    };
    const spring = base.maps.map_black_spring as GameState['maps'][string];
    const started = reduce(
      {
        ...base,
        maps: {
          ...base.maps,
          map_black_spring: { ...spring, rest: { x: 0, y: 0, width: 60, height: 60 } },
        },
      },
      {
        type: 'startFight',
        map: 'map_black_spring',
        characters: ['character_nil'],
        monsters: [],
        exploring: true,
      },
    );
    const local = { ...NOTHING, local: true };
    expect(hintDue({ ...started, profile: 'player' }, local, ['explore'])).toBe('rest_room');
    expect(hintDue({ ...started, profile: 'player' }, local, ['explore', 'rest_room'])).toBeNull();
  });
});

describe('the first full bank (answer 743 A)', () => {
  it('says where to get more room, once', () => {
    const base = startedCampaign();
    const nil = base.characters.character_nil;
    if (!nil) {
      throw new Error('no Nil');
    }
    const coin = { kind: 'gem' as const, gem: 'gem_money_copper' };
    const full: GameState = {
      ...base,
      profile: 'player',
      playMode: 'videogame',
      selected: 'character_nil',
      characters: { ...base.characters, character_nil: { ...nil, bank: nil.bank.map(() => coin) } },
    };
    expect(hintDue(full, { ...NOTHING, sheet: true }, [])).toBe('bank_full');
    expect(hintDue(full, { ...NOTHING, sheet: true }, ['bank_full'])).toBe('sheet');
    expect(hintDue({ ...full, characters: base.characters }, { ...NOTHING, sheet: true }, [])).toBe(
      'sheet',
    );
  });
});
