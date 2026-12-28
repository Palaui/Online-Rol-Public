import { deviceIconSvg, gemIconSvg, moneyIconSvg, weaponIconSvg } from './gemIcon.ts';
import type { PieceView } from './piecePresenter.ts';

export function pieceIcon(view: PieceView): string {
  if (view.type === 'weapon') {
    return weaponIconSvg(view.rarity, view.name, view.icon, view.marks);
  }
  if (view.type === 'device') {
    return deviceIconSvg(view.rarity, view.copies ?? 0, view.name);
  }
  if (view.value !== undefined) {
    return moneyIconSvg(view.rarity, view.value, view.name);
  }
  return gemIconSvg(view.type, view.rarity, view.name, view.marks);
}
