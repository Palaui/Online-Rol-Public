import { text } from '../content/text/texts.ts';
import {
  type Faction,
  isFaction,
  STANDINGS,
  type Standing,
} from '../core/reputation/reputation.ts';

export const FACTION_MARKS: Readonly<Record<Faction, string>> = {
  order: '⚒',
  balance: '☯',
  rupture: '⛓',
  vein: '💠',
  guilds: '🏛',
};

export function factionName(faction: string): string {
  return isFaction(faction) ? text(`faction_${faction}`) : faction;
}

export function factionAbout(faction: Faction): string {
  return text(`faction_about_${faction}`);
}

export function standingName(standing: string): string {
  return (STANDINGS as readonly string[]).includes(standing)
    ? text(`standing_${standing as Standing}`)
    : standing;
}
