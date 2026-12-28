export const RENAMED_IDS: Readonly<Record<string, string>> = {
  gem_weapon_whirl: 'gem_skill_whirl',
  gem_spear_throw: 'gem_skill_spear_throw',
  gem_spear_recall: 'gem_skill_spear_recall',
  gem_spear_warp: 'gem_skill_spear_warp',
  gem_shadow_stab: 'gem_skill_shadow_stab',
  gem_hunt_mark: 'gem_skill_hunt_mark',
  gem_duel_lunge: 'gem_skill_duel_lunge',
  gem_pierce_arrow: 'gem_skill_pierce_arrow',
  gem_daze_smash: 'gem_skill_daze_smash',
  gem_siege_bolt: 'gem_skill_siege_bolt',
  gem_chain_pull: 'gem_skill_chain_pull',
  gem_quake_slam: 'gem_skill_quake_slam',
  gem_fire_ball: 'gem_skill_fire_ball',
  gem_ice_ray: 'gem_skill_ice_ray',
  gem_chain_lightning: 'gem_skill_chain_lightning',
  gem_shadow_edge: 'gem_weapon_shadow_edge',
  gem_hunt_instinct: 'gem_weapon_hunt_instinct',
  gem_duel_riposte: 'gem_weapon_duel_riposte',
  gem_pierce_string: 'gem_weapon_pierce_string',
  gem_daze_blow: 'gem_weapon_daze_blow',
  gem_siege_reload: 'gem_weapon_siege_reload',
  gem_siege_steady: 'gem_weapon_siege_steady',
  gem_chain_hold: 'gem_weapon_chain_hold',
  gem_quake_core: 'gem_weapon_quake_core',
  gem_backstab: 'gem_weapon_backstab',
  gem_moon_fang: 'gem_weapon_moon_fang',
  family_gem_breakers: 'family_gem_blunt',
  family_gem_edge: 'family_gem_forge',
  family_gem_arrows: 'family_gem_shooting',
};

function renamed(id: string): string {
  return Object.hasOwn(RENAMED_IDS, id) ? (RENAMED_IDS[id] ?? id) : id;
}

export function withRenamedIds(value: unknown): unknown {
  if (typeof value === 'string') {
    return renamed(value);
  }
  if (Array.isArray(value)) {
    return value.map(withRenamedIds);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, each]) => [renamed(key), withRenamedIds(each)]),
    );
  }
  return value;
}
