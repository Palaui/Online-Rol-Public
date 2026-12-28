import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { bossRulesFit, warnedAttacks } from '../../src/core/fight/boss.ts';

const state = sampleCampaign();

describe('the bosses of the world (Concept Guild Missions)', () => {
  it('give every boss rules that fit: known forms, shields, summons and warned blows', () => {
    const bosses = Object.values(state.monsters).filter((monster) => monster.boss);
    expect(bosses.length).toBeGreaterThanOrEqual(6);
    for (const boss of bosses) {
      expect(boss.boss && bossRulesFit(state, boss.boss), boss.id).toBe(true);
    }
  });

  it('make the heads of the dungeons bosses too (answer 699 A)', () => {
    const heads = [
      'monster_foreman',
      'monster_order_captain',
      'monster_spider_mother',
      'monster_alpha_wolf',
      'monster_bandit_chief',
    ];
    expect(heads.filter((id) => !state.monsters[id]?.boss)).toEqual([]);
  });

  it('give the Engolidor three phases with their own warned blows (answers 709 A and 715 A)', () => {
    const forms = ['monster_engolidor', 'monster_engolidor_roof', 'monster_engolidor_whirl'];
    const kinds = forms.map((id) =>
      warnedAttacks(state.monsters[id]?.boss).map((attack) => attack.kind),
    );
    expect(kinds).toEqual([
      ['flood', 'blast'],
      ['blast', 'flood'],
      ['toll', 'ring'],
    ]);
    expect(state.monsters.monster_engolidor?.boss?.phases?.map((phase) => phase.below)).toEqual([
      60, 30,
    ]);
    expect(state.monsters.monster_engolidor_roof?.boss?.summon?.template).toBe(
      'monster_engolidor_spawn',
    );
    expect(warnedAttacks(state.monsters.monster_engolidor_whirl?.boss)[1]?.leaves).toBe('rubble');
  });

  it('give the Cor de la Vena a crystal shield, a pulse and an exposed overload (answer 710 A)', () => {
    const forms = ['monster_vein_heart', 'monster_vein_heart_pulse', 'monster_vein_heart_overload'];
    const rules = forms.map((id) => state.monsters[id]?.boss);
    expect(rules.map((each) => warnedAttacks(each).map((attack) => attack.kind))).toEqual([
      ['ring'],
      ['cross', 'toll'],
      ['blast'],
    ]);
    expect(rules[0]?.shield).toBe('devices');
    expect(rules[1]?.summon?.template).toBe('monster_blue_wisp');
    expect(rules[2]?.exposed).toBe(true);
    expect(state.maps.map_blue_vein?.devices?.map((device) => device.kind)).toEqual([
      'crystal',
      'crystal',
    ]);
  });
});
