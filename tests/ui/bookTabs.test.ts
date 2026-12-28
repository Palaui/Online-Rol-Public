import { describe, expect, it } from 'vitest';
import { createBrush } from '../../src/core/map/brush.ts';
import { ALL_TAB, chosenTab, inTab } from '../../src/ui/bookTabs.ts';
import { questGroup, questTabs, visibleQuests } from '../../src/ui/questEntries.ts';
import { startedCampaign } from '../content/startingParty.ts';

const TABS = [
  { id: 'skill', label: 'Habilitats', count: 3 },
  { id: 'core', label: 'Ànimes', count: 2 },
];

describe('the book sub-selector (answers 837 A, 838 A, 844 A, 846 A)', () => {
  it('starts on every category and remembers the one chosen for each chapter', () => {
    const brush = createBrush();
    expect(chosenTab(brush, 'gems', TABS)).toBe(ALL_TAB);
    brush.set({ bookTabs: { gems: 'skill' } });
    expect(chosenTab(brush, 'gems', TABS)).toBe('skill');
    expect(chosenTab(brush, 'looks', TABS)).toBe(ALL_TAB);
    brush.set({ bookTabs: { gems: 'gone' } });
    expect(chosenTab(brush, 'gems', TABS)).toBe(ALL_TAB);
  });

  it('lets every entry through on all, and only its own category otherwise', () => {
    expect(inTab(ALL_TAB, 'skill')).toBe(true);
    expect(inTab('skill', 'skill')).toBe(true);
    expect(inTab('skill', 'core')).toBe(false);
  });

  it('splits the quests into main, guild and side, counting each', () => {
    const state = startedCampaign();
    const tabs = questTabs(state);
    expect(tabs.map((tab) => tab.id)).toEqual(['main', 'guild', 'side']);
    const quests = visibleQuests(state);
    expect(tabs.reduce((sum, tab) => sum + tab.count, 0)).toBe(quests.length);
    for (const quest of quests) {
      expect(questGroup(quest)).toBe(quest.main ? 'main' : questGroup(quest));
    }
  });
});
