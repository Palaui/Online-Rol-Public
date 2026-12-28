import { type TextKey, text } from '../content/text/texts.ts';
import { hiddenShift, type Roll, realTotal, shownTotal } from '../core/dice/dice.ts';

type Shown = Pick<Roll, 'spec' | 'faces' | 'parts' | 'against' | 'hit'>;

export function partLabel(key: string): string {
  return text(`abbr_${key}` as TextKey);
}

function signedPart(label: string, value: number): string {
  return value < 0 ? ` − ${label} ${-value}` : ` + ${label} ${value}`;
}

export function rollText(roll: Shown, isMaster = false): string {
  const { count, sides, modifier } = roll.spec;
  const dice =
    count === 1
      ? `d${sides} ${roll.faces[0] ?? ''}`
      : `${count}d${sides} (${roll.faces.join('+')})`;
  const parts = roll.parts ?? [];
  const named = parts.reduce((sum, part) => sum + part.value, 0);
  const loose = modifier - named;
  const added = [
    ...parts
      .filter((part) => part.value !== 0)
      .map((part) => signedPart(partLabel(part.key), part.value)),
    ...(loose === 0 ? [] : [loose < 0 ? ` − ${-loose}` : ` + ${loose}`]),
  ];
  const sum = added.length > 0 || count > 1 ? ` = ${shownTotal(roll)}` : '';
  const against = roll.against
    ? ` ${text('roll_against')} ${partLabel(roll.against.key)} ${roll.against.value}`
    : '';
  const hidden = hiddenShift(roll);
  const secret =
    isMaster && hidden !== 0
      ? ` (${text('roll_hidden')} ${hidden > 0 ? '+' : '−'}${Math.abs(hidden)} → ${realTotal(roll)})`
      : '';
  const result = roll.hit === undefined ? '' : ` · ${text(roll.hit ? 'roll_hit' : 'roll_miss')}`;
  return `${dice}${added.join('')}${sum}${against}${secret}${result}`;
}
