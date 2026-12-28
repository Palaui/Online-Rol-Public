import type Phaser from 'phaser';
import type { Person } from '../../core/map/people.ts';
import type { QuestMark } from '../../core/quests/quests.ts';
import type { Vendor } from '../../core/shops/shops.ts';
import { paintQuestMark, paintReadyMark } from '../questMarkPainter.ts';

export type Badge =
  | 'main'
  | 'side'
  | 'ready'
  | 'active'
  | 'talk'
  | 'heal'
  | 'unfix'
  | 'weapons'
  | 'gems'
  | 'wares';

type Graphics = Phaser.GameObjects.Graphics;

const INK = 0x2a2116;
const GOLD = 0xf2c14e;
const SILVER = 0xd5dae2;
const BUBBLE = 0xf4ede0;
const DISC = 0x262a36;
const STEEL = 0xd8dee6;
const QUEST_RISE = 0.9;

export function personBadges(person: Person, mark: QuestMark | null): Badge[] {
  const quest: Badge[] =
    mark === 'ready'
      ? ['ready']
      : mark === 'main'
        ? ['main']
        : mark === 'new'
          ? ['side']
          : mark === 'active'
            ? ['active']
            : [];
  const services: Badge[] = [
    ...(person.healPrice > 0 ? (['heal'] as const) : []),
    ...(person.unfixes ? (['unfix'] as const) : []),
  ];
  return quest.length + services.length > 0 ? [...quest, ...services] : ['talk'];
}

export function vendorBadges(vendor: Vendor): Badge[] {
  const kinds = new Set(vendor.stock.map((item) => item.piece.kind));
  if (kinds.size === 1 && kinds.has('weapon')) {
    return ['weapons'];
  }
  if (kinds.size === 1 && kinds.has('gem')) {
    return ['gems'];
  }
  return ['wares'];
}

function disc(graphics: Graphics, x: number, y: number, radius: number, colour: number) {
  graphics.fillStyle(INK, 0.9);
  graphics.fillCircle(x, y, radius * 1.15);
  graphics.fillStyle(colour, 1);
  graphics.fillCircle(x, y, radius);
}

function bubble(graphics: Graphics, x: number, y: number, radius: number, colour: number) {
  graphics.fillStyle(INK, 0.6);
  graphics.fillRoundedRect(
    x - radius * 1.2,
    y - radius * 0.8,
    radius * 2.4,
    radius * 1.6,
    radius * 0.5,
  );
  graphics.fillStyle(colour, 1);
  graphics.fillRoundedRect(
    x - radius * 1.05,
    y - radius * 0.65,
    radius * 2.1,
    radius * 1.3,
    radius * 0.4,
  );
  graphics.fillStyle(INK, 1);
  for (let dot = -1; dot <= 1; dot += 1) {
    graphics.fillCircle(x + dot * radius * 0.6, y, radius * 0.18);
  }
}

function gem(graphics: Graphics, x: number, y: number, half: number, colour: number) {
  graphics.fillStyle(colour, 1);
  graphics.fillTriangle(x, y - half, x + half * 0.75, y, x, y + half);
  graphics.fillTriangle(x, y - half, x - half * 0.75, y, x, y + half);
}

function paintBadge(graphics: Graphics, badge: Badge, x: number, y: number, radius: number) {
  switch (badge) {
    case 'main':
      graphics.fillStyle(GOLD, 0.35);
      graphics.fillCircle(x, y - radius * QUEST_RISE, radius * 2.5);
      paintQuestMark(graphics, x, y - radius * QUEST_RISE, radius * 1.9);
      return;
    case 'side':
      paintQuestMark(graphics, x, y - radius * QUEST_RISE, radius * 1.5, SILVER);
      return;
    case 'ready':
      paintReadyMark(graphics, x, y - radius * QUEST_RISE, radius * 1.7);
      return;
    case 'active':
      bubble(graphics, x, y, radius * 0.9, GOLD);
      return;
    case 'talk':
      bubble(graphics, x, y, radius * 0.75, BUBBLE);
      return;
    case 'heal':
      disc(graphics, x, y, radius * 0.9, BUBBLE);
      graphics.fillStyle(0x3e9a4c, 1);
      graphics.fillRect(x - radius * 0.18, y - radius * 0.6, radius * 0.36, radius * 1.2);
      graphics.fillRect(x - radius * 0.6, y - radius * 0.18, radius * 1.2, radius * 0.36);
      return;
    case 'unfix':
      disc(graphics, x, y, radius * 0.9, 0x6b3f8f);
      gem(graphics, x, y, radius * 0.6, 0xff8fc8);
      return;
    case 'weapons':
      disc(graphics, x, y, radius * 0.9, DISC);
      graphics.lineStyle(Math.max(1.5, radius * 0.22), STEEL, 1);
      graphics.lineBetween(
        x - radius * 0.45,
        y + radius * 0.45,
        x + radius * 0.5,
        y - radius * 0.5,
      );
      graphics.lineStyle(Math.max(1.5, radius * 0.2), GOLD, 1);
      graphics.lineBetween(
        x - radius * 0.5,
        y + radius * 0.05,
        x - radius * 0.05,
        y + radius * 0.5,
      );
      return;
    case 'gems':
      disc(graphics, x, y, radius * 0.9, DISC);
      gem(graphics, x, y, radius * 0.6, 0x7fd3ff);
      return;
    case 'wares':
      disc(graphics, x, y, radius * 0.9, DISC);
      graphics.fillStyle(GOLD, 1);
      graphics.fillCircle(x, y, radius * 0.5);
      graphics.fillStyle(0xc8962e, 1);
      graphics.fillCircle(x, y, radius * 0.3);
      return;
  }
}

export function paintBadges(
  graphics: Graphics,
  badges: readonly Badge[],
  centreX: number,
  y: number,
  size: number,
): void {
  const radius = size * 0.15;
  const gap = radius * 2.5;
  const first = centreX - ((badges.length - 1) * gap) / 2;
  badges.forEach((badge, index) => {
    paintBadge(graphics, badge, first + index * gap, y, radius);
  });
}
