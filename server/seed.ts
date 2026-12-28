import { withNewContent } from '../src/content/newContent.ts';
import { emptyCampaign, sampleCampaign, startingCharacter } from '../src/content/sampleCampaign.ts';
import { WORLD_BASE, worldContent } from '../src/content/world.ts';
import type { Character, GameState } from '../src/core/state/gameState.ts';

export function seedCampaign(): GameState {
  return { ...sampleCampaign(), profile: 'master', playMode: 'role' };
}

export function upToDate(state: GameState): GameState {
  return withNewContent(state);
}

export function freshCampaign(): GameState {
  return { ...emptyCampaign(), profile: 'master', playMode: 'role' };
}

export function playerCharacter(id: string, name: string, login: string): Character {
  return startingCharacter(id, name, login);
}

export function repoWorld() {
  return { content: worldContent(), base: WORLD_BASE };
}
