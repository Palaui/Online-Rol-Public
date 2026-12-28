import type { BattleMap } from '../../core/map/battleMap.ts';

const terrainKeys = new WeakMap<BattleMap, string>();

export function terrainKeyOf(shown: BattleMap): string {
  const kept = terrainKeys.get(shown);
  if (kept !== undefined) {
    return kept;
  }
  const props = (shown.props ?? []).map((prop) => `${prop.kind}${prop.tile.x},${prop.tile.y}`);
  const decor = (shown.decor ?? []).map(
    (each) =>
      `${each.piece}@${each.centreX},${each.centreY},${each.angle},${each.scale},${each.flip},${each.layer}`,
  );
  const key = `${shown.id}|${shown.style}|${shown.width}|${shown.tiles}|${shown.floors ?? ''}|${props.join(';')}|${decor.join(';')}`;
  terrainKeys.set(shown, key);
  return key;
}
