import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { text } from '../../src/content/text/texts.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { FIRST_QUEST } from '../../src/core/tutorial/lessons.ts';
import { INTRO, introDue } from '../../src/ui/valleyIntro.ts';

const player: GameState = { ...sampleCampaign(), profile: 'player', playMode: 'role' };

describe('the valley’s intro before creating a character (answer 620 A)', () => {
  it('shows once to whoever is about to build a character, never to the role master', () => {
    expect(introDue(player, 1, [])).toBe(true);
    expect(introDue(player, 1, [INTRO])).toBe(false);
    expect(introDue(player, 0, [])).toBe(false);
    expect(introDue({ ...player, profile: 'master' }, 1, [])).toBe(false);
    expect(introDue({ ...player, creation: null }, 1, [])).toBe(false);
  });

  it('never covers the menus of the server’s master, even in the videogame (playtest of 2026-11-10)', () => {
    const videogame = { ...player, playMode: 'videogame' as const };
    expect(introDue(videogame, 1, [])).toBe(true);
    expect(introDue(videogame, 1, [], true)).toBe(false);
  });

  it('sends the group to whoever gives the first quest', () => {
    const giver = player.quests[FIRST_QUEST]?.giver;
    const person =
      giver && 'person' in giver
        ? player.maps[giver.map]?.people.find((each) => each.id === giver.person)
        : undefined;
    const name = person?.name.split(',')[0] ?? 'nobody';
    expect(text('intro_party')).toContain(name);
  });
});
