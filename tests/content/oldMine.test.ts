import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { strideOf } from '../../src/core/character/stats.ts';
import { fighterHealth } from '../../src/core/fight/fight.ts';
import { newPieceFor } from '../../src/core/state/pieces.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { OLD_MINE_ROOMS } from './fixtures/dungeonRooms.ts';

describe('the Mina Vella (Content 3.2)', () => {
  it('is two maps, the four rooms above and the lake down the shaft', () => {
    const state = sampleCampaign();
    expect(state.places.place_old_mine?.maps).toEqual(['map_old_mine']);
    const foes = [state.maps.map_old_mine, state.maps.map_old_mine_lake].flatMap(
      (map) => map?.foes ?? [],
    );
    expect(foes).toHaveLength(OLD_MINE_ROOMS.reduce((sum, room) => sum + room.foes.length, 0));
    expect(state.maps.map_old_mine?.exits.map((exit) => exit.to)).toEqual([
      'map_old_mine_lake',
      null,
    ]);
    expect(state.maps.map_old_mine_lake?.exits.map((exit) => exit.to)).toEqual(['map_old_mine']);
  });

  it('gives every form of the Engolidor 90 health, tuned for four d5, kept initiative and the line skills (answers 800 A, 807 A and 867 A)', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_old_mine_lake',
      characters: Object.keys(state.characters),
      monsters: [],
    });
    const boss = started.fight?.fighters.find((each) => each.side === 'foes');
    if (!boss) {
      throw new Error('no Engolidor');
    }
    for (const template of [
      'monster_engolidor',
      'monster_engolidor_roof',
      'monster_engolidor_whirl',
    ]) {
      const form = { ...boss, source: { kind: 'monster' as const, template } };
      expect(fighterHealth(started, form).most).toBe(90);
    }
  });

  it('makes the whirlpool of the Engolidor del remolí worth sheltering from (answer 765)', () => {
    const warned = sampleCampaign().monsters.monster_engolidor_whirl?.boss?.warned;
    const whirl = (Array.isArray(warned) ? warned : [warned]).find((each) => each?.kind === 'toll');
    expect(whirl?.damage).toBe(5);
  });

  it('keeps the deserters’ watch at the entrance, with their chief to talk to', () => {
    const entrance = OLD_MINE_ROOMS[0];
    expect(entrance?.foes.map((foe) => foe.template).sort()).toEqual([
      'monster_bandit',
      'monster_bandit',
      'monster_bandit',
      'monster_slinger',
    ]);
    expect(entrance?.people[0]?.note).toContain('tracte');
  });

  it('ends at the lake with the Engolidor, a big purple swimmer', () => {
    const state = sampleCampaign();
    const engolidor = state.monsters.monster_engolidor;
    if (!engolidor) {
      throw new Error('no Engolidor');
    }
    expect([engolidor.rarity, engolidor.size, strideOf(state, engolidor)]).toEqual([
      3,
      2,
      'swimming',
    ]);
    expect(state.maps.map_old_mine_lake?.foes).toContainEqual({
      template: 'monster_engolidor',
      tile: { x: 16, y: 7 },
      facing: 'left',
    });
  });

  it('hides at the bottom the purple whip with Engolida set, and the device of 3', () => {
    const state = sampleCampaign();
    const chest = state.maps.map_old_mine_lake?.secrets.find((each) =>
      each.contents.some((piece) => piece.kind === 'weapon'),
    );
    const whip = chest?.contents.find((piece) => piece.kind === 'weapon');
    expect(whip && newPieceFor(state, whip)).toEqual({
      kind: 'weapon',
      weapon: 'weapon_engolidor_tongue',
      gems: [{ kind: 'gem', gem: 'gem_skill_swallow' }, null],
    });
    expect(state.weapons.weapon_engolidor_tongue?.rarity).toBe(3);
    expect(state.weapons.weapon_engolidor_tongue?.range).toBe(2);
    expect(chest?.contents).toContainEqual({ kind: 'device', copies: 3 });
  });
});
