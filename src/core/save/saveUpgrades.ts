import type { Upgrade } from './saveUpgradeHelpers.ts';
import { EARLY_UPGRADES } from './saveUpgradesEarly.ts';
import { LATE_UPGRADES } from './saveUpgradesLate.ts';
import { MIDDLE_UPGRADES } from './saveUpgradesMiddle.ts';

export const UPGRADES: Readonly<Record<number, Upgrade>> = {
  ...EARLY_UPGRADES,
  ...MIDDLE_UPGRADES,
  ...LATE_UPGRADES,
};
