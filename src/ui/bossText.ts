import { text } from '../content/text/texts.ts';
import { type BossRules, warnedAttacks } from '../core/fight/boss.ts';
import type { GameState } from '../core/state/gameState.ts';

function formName(state: GameState, template: string): string {
  return state.monsters[template]?.name ?? template;
}

export function bossFacts(state: GameState, rules: BossRules): string[] {
  return [
    ...(rules.phases ?? []).map((phase) =>
      text('boss_phase', { share: phase.below, form: formName(state, phase.becomes) }),
    ),
    ...(rules.bond ? [text('boss_bond', { form: formName(state, rules.bond) })] : []),
    ...(rules.shield === 'devices' ? [text('boss_shield_devices')] : []),
    ...(warnedAttacks(rules).length > 1 ? [text('boss_warned_rotation')] : []),
    ...warnedAttacks(rules).flatMap((warned) => [
      text(`boss_warned_${warned.kind}`, {
        every: warned.every,
        damage: warned.damage,
        reach: warned.reach,
        push: warned.push ?? 0,
        count: warned.count ?? 1,
      }),
      ...(warned.pull ? [text('boss_warned_pull', { pull: warned.pull })] : []),
      ...(warned.push && warned.kind !== 'toll'
        ? [text('boss_warned_push', { push: warned.push })]
        : []),
      ...(warned.leaves ? [text(`boss_warned_leaves_${warned.leaves}`)] : []),
      ...(warned.everyone ? [text('boss_warned_everyone')] : []),
      ...(warned.steady ? [text('boss_warned_steady')] : []),
      ...(warned.untilDevices ? [text('boss_warned_devices')] : []),
    ]),
    ...(rules.flying ? [text('boss_flying')] : []),
    ...(rules.exposed ? [text('boss_exposed')] : []),
    ...(rules.summon
      ? [
          text(rules.summon.untilDevices ? 'boss_summon_devices' : 'boss_summon', {
            count: rules.summon.count,
            form: formName(state, rules.summon.template),
            every: rules.summon.every,
            most: rules.summon.most,
          }),
        ]
      : []),
  ];
}
