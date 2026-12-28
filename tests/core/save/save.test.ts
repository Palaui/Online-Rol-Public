import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { PLAIN_SKILL } from '../../../src/core/gems/gems.ts';
import { emptyMap } from '../../../src/core/map/battleMap.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import { restoreState, SAVE_VERSION, serializeState } from '../../../src/core/save/save.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO, slot, testCampaign } from '../state/testCampaign.ts';

describe('saving (Platforms 4.1)', () => {
  it('restores exactly what was saved, hand included', () => {
    const state = reduce(testCampaign(), { type: 'touchSlot', slot: slot('weapons', 0) });
    expect(restoreState(serializeState(state))).toEqual(state);
    expect(restoreState(serializeState(sampleCampaign()))).toEqual(sampleCampaign());
  });

  it('opens saves from before the party, showing their first character', () => {
    const { selected: _, ...old } = testCampaign();
    const restored = restoreState(JSON.stringify({ version: 1, state: old }));
    expect(restored).toEqual(testCampaign());
  });

  it('refuses broken, foreign or newer saves instead of loading them', () => {
    const good = JSON.parse(serializeState(testCampaign()));
    const broken = (change: (file: typeof good) => void) => {
      const copy = structuredClone(good);
      change(copy);
      return JSON.stringify(copy);
    };
    for (const text of [
      'not json',
      'null',
      JSON.stringify({ version: SAVE_VERSION + 1, state: good.state }),
      broken((file) => {
        file.state.profile = 'boss';
      }),
      broken((file) => {
        file.state.selected = 'nobody';
      }),
      broken((file) => {
        file.state.hand = { kind: 'gem' };
      }),
      broken((file) => {
        file.state.gems.core.type = 'fire';
      }),
      broken((file) => {
        file.state.characters.hero.weapons = [{ kind: 'gem', gem: 'core' }];
      }),
    ]) {
      expect(restoreState(text)).toBeNull();
    }
  });
});

describe('saves from before evolutions', () => {
  it('open with no evolution on any gem', () => {
    const now = testCampaign();
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, { evolutions: _, ...gem }]) => [id, gem]),
    );
    const restored = restoreState(JSON.stringify({ version: 2, state: { ...now, gems } }));
    expect(restored).toEqual(now);
  });
});

describe('saves from before skill effects', () => {
  it('keep each skill area as a damage skill, with no monster weapons left', () => {
    const now = testCampaign();
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, { skill, ...gem }]) => [
        id,
        { ...gem, area: id === 'spin' ? 'line' : skill.area },
      ]),
    );
    const characters = Object.fromEntries(
      Object.entries(now.characters).map(([id, { skills: _, ...character }]) => [id, character]),
    );
    const restored = restoreState(
      JSON.stringify({ version: 11, state: { ...now, gems, characters } }),
    );
    expect(restored?.gems.spin?.skill).toEqual({ ...PLAIN_SKILL, area: 'line', size: 3 });
    expect(restored?.gems.core?.skill).toEqual(PLAIN_SKILL);
    expect(restored?.characters.hero?.skills).toEqual([]);
  });
});

describe('saves from before skill cooldowns', () => {
  it('open a fight in progress with every skill ready', () => {
    const now = reduce(arena(), {
      type: 'startFight',
      map: 'field',
      characters: [HERO],
      monsters: [{ template: 'wolf', count: 1 }],
    });
    const fight = now.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const fighters = fight.fighters.map(({ cooldowns: _, ...fighter }) => fighter);
    const old = { ...now, fight: { ...fight, fighters } };
    expect(restoreState(JSON.stringify({ version: 12, state: old }))).toEqual(now);
  });
});

describe('saves from before one skill type', () => {
  it('turn weapon and monster skills into plain skills, a monster attack into damage', () => {
    const now = testCampaign();
    const spin = now.gems.spin;
    if (!spin) {
      throw new Error('missing spin');
    }
    const { range: _, ...oldSkill } = spin.skill;
    const old = {
      ...now,
      gems: {
        ...now.gems,
        spin: { ...spin, type: 'weaponSkill', skill: { ...oldSkill, attack: 0, range: 1 } },
        claw: {
          ...spin,
          id: 'claw',
          type: 'monsterSkill',
          bonus: { damage: 1 },
          skill: { ...oldSkill, attack: 2, range: 4 },
        },
      },
      monsters: {
        wolf: {
          id: 'wolf',
          name: 'Llop',
          rarity: 1,
          core: null,
          passives: [],
          weapons: [],
          skills: [{ kind: 'gem', gem: 'claw' }],
          bank: [],
          wounds: 0,
          adjust: {},
          size: 1,
          loot: [
            {
              from: 1,
              to: 20,
              rewards: [
                {
                  kind: 'randomGem',
                  types: ['weaponSkill', 'monsterSkill'],
                  rarities: [],
                  count: 1,
                },
              ],
            },
          ],
        },
      },
    };
    const restored = restoreState(JSON.stringify({ version: 13, state: old }));
    expect(restored?.gems.spin).toEqual(spin);
    expect(restored?.gems.claw).toMatchObject({
      type: 'skill',
      bonus: { damage: 3 },
      skill: { range: 4 },
    });
    expect(restored?.monsters.wolf?.loot[0]?.rewards[0]).toMatchObject({ types: ['skill'] });
  });
});

describe('saves from before fixed gems', () => {
  it('fix weapon gems to their weapon and leave the rest free', () => {
    const now = testCampaign();
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, { extractable: _, ...gem }]) => [id, gem]),
    );
    const restored = restoreState(JSON.stringify({ version: 14, state: { ...now, gems } }));
    expect(restored?.gems.sharp?.extractable).toBe(false);
    expect(restored?.gems.spin?.extractable).toBe(false);
    expect(restored?.gems.tough?.extractable).toBe(true);
  });
});

describe('saves from before evolution rolls', () => {
  it('turn a single evolution into one row for the whole d20', () => {
    const now = testCampaign();
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, { evolutions: _, ...gem }]) => [
        id,
        { ...gem, evolvesInto: id === 'guard' ? 'tough' : null },
      ]),
    );
    const restored = restoreState(JSON.stringify({ version: 16, state: { ...now, gems } }));
    expect(restored?.gems.guard?.evolutions).toEqual([{ from: 1, to: 20, gem: 'tough' }]);
    expect(restored?.gems.tough?.evolutions).toEqual([]);
  });
});

describe('saves from before map styles', () => {
  it('draw every old battle map as a dungeon', () => {
    const now = { ...testCampaign(), maps: { cave: emptyMap('cave', 'Cova', 5, 5) } };
    const maps = Object.fromEntries(
      Object.entries(now.maps).map(([id, { style: _, ...map }]) => [id, map]),
    );
    const restored = restoreState(JSON.stringify({ version: 31, state: { ...now, maps } }));
    expect(restored?.maps.cave?.style).toBe('dungeon');
  });
});

describe('saves from before vendors', () => {
  it('open every old battle map with nobody selling', () => {
    const now = { ...testCampaign(), maps: { cave: emptyMap('cave', 'Cova', 5, 5) } };
    const maps = Object.fromEntries(
      Object.entries(now.maps).map(([id, { vendors: _, ...map }]) => [id, map]),
    );
    const restored = restoreState(JSON.stringify({ version: 32, state: { ...now, maps } }));
    expect(restored?.maps.cave?.vendors).toEqual([]);
  });
});

describe('saves from before skill uses', () => {
  it('give every skill no limit and nobody spent anything', () => {
    const { spentUses: _, ...now } = testCampaign();
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, gem]) => {
        const { uses: _uses, restoredBy: _rest, ...skill } = gem.skill;
        return [id, { ...gem, skill }];
      }),
    );
    const restored = restoreState(JSON.stringify({ version: 33, state: { ...now, gems } }));
    expect(restored?.spentUses).toEqual({});
    expect(restored?.gems.spin?.skill).toMatchObject({ uses: 0, restoredBy: 'short' });
  });
});

describe('saves from before rests', () => {
  it('start with no short rest taken anywhere', () => {
    const now = testCampaign();
    const { shortRests: _, ...journey } = now.journey;
    const restored = restoreState(JSON.stringify({ version: 34, state: { ...now, journey } }));
    expect(restored?.journey.shortRests).toEqual([]);
  });
});

describe('saves from before dungeon progress', () => {
  it('start with nothing won or completed', () => {
    const { progress: _, ...now } = testCampaign();
    const restored = restoreState(JSON.stringify({ version: 35, state: now }));
    expect(restored?.progress).toEqual({ wonMaps: [], completedPlaces: [], beaten: [] });
  });
});

describe('saves from before chests', () => {
  it('give every secret an empty inside', () => {
    const map = mapFromText('cave', {
      name: 'Cova',
      rows: ['.....', '.....', '.....', '.....', '.....'],
      secrets: [{ kind: 'trap', tile: { x: 1, y: 1 }, difficulty: 10 }],
    });
    const old = {
      ...map,
      secrets: map.secrets.map(({ contents: _, ...secret }) => secret),
    };
    const now = { ...testCampaign(), maps: { cave: old } };
    const restored = restoreState(JSON.stringify({ version: 36, state: now }));
    expect(restored?.maps.cave?.secrets[0]?.contents).toEqual([]);
  });
});

describe('saves from before exits', () => {
  it('open every map with no way out', () => {
    const { exits: _, ...map } = emptyMap('cave', 'Cova', 5, 5);
    const now = { ...testCampaign(), maps: { cave: map } };
    const restored = restoreState(JSON.stringify({ version: 37, state: now }));
    expect(restored?.maps.cave?.exits).toEqual([]);
  });
});

describe('saves from before master notes', () => {
  it('give every place empty notes', () => {
    const state = sampleCampaign();
    const places = Object.fromEntries(
      Object.entries(state.places).map(([id, { notes: _, ...place }]) => [id, place]),
    );
    const restored = restoreState(JSON.stringify({ version: 38, state: { ...state, places } }));
    expect(restored?.places.place_riudarenes?.notes).toBe('');
  });
});

describe('saves from before strides', () => {
  it('make every gem walk', () => {
    const state = sampleCampaign();
    const gems = Object.fromEntries(
      Object.entries(state.gems).map(([id, { stride: _, ...gem }]) => [id, gem]),
    );
    const restored = restoreState(JSON.stringify({ version: 39, state: { ...state, gems } }));
    expect(restored?.gems.gem_core_bat?.stride).toBe('walking');
  });
});

describe('saves from before big creatures', () => {
  it('make every monster one tile big', () => {
    const state = sampleCampaign();
    const monsters = Object.fromEntries(
      Object.entries(state.monsters).map(([id, { size: _, ...monster }]) => [id, monster]),
    );
    const restored = restoreState(JSON.stringify({ version: 41, state: { ...state, monsters } }));
    expect(restored?.monsters.monster_bat?.size).toBe(1);
  });
});

describe('saves from before consumables', () => {
  it('make every gem cast nothing', () => {
    const state = sampleCampaign();
    const gems = Object.fromEntries(
      Object.entries(state.gems).map(([id, { casts: _, ...gem }]) => [id, gem]),
    );
    const restored = restoreState(JSON.stringify({ version: 43, state: { ...state, gems } }));
    expect(restored?.gems.gem_core_bat?.casts).toBeNull();
  });
});

describe('saves from before merge costs by rarity', () => {
  it('forget the copies each gem used to ask for', () => {
    const state = sampleCampaign();
    const gems = Object.fromEntries(
      Object.entries(state.gems).map(([id, gem]) => [id, { ...gem, copiesToMerge: 3 }]),
    );
    const restored = restoreState(JSON.stringify({ version: 58, state: { ...state, gems } }));
    expect(restored?.gems.gem_core_bat).toEqual(state.gems.gem_core_bat);
  });
});

describe('saves from before weapon merging', () => {
  it('give every weapon no evolution and no gems of its own', () => {
    const state = sampleCampaign();
    const weapons = Object.fromEntries(
      Object.entries(state.weapons).map(([id, { evolutions: _, gems: __, ...weapon }]) => [
        id,
        weapon,
      ]),
    );
    const restored = restoreState(JSON.stringify({ version: 59, state: { ...state, weapons } }));
    expect(restored?.weapons.weapon_old_sword?.evolutions).toEqual([]);
    expect(restored?.weapons.weapon_old_sword?.gems).toEqual([]);
  });
});

describe('saves from before the master-alone mode was dropped (Season 25)', () => {
  it('play the role mode, which a master alone can lead too', () => {
    const now = { ...testCampaign(), playMode: 'masterSolo' };
    const restored = restoreState(JSON.stringify({ version: 73, state: now }));
    expect(restored?.playMode).toBe('role');
  });
});
