import { text } from '../content/text/texts.ts';
import { PIECE_SETS, type PieceSet } from '../core/gems/pieceSets.ts';
import { choices, field } from './formControls.ts';

export function setName(set: PieceSet): string {
  return text(`set_${set}`);
}

export function pieceSetField(
  current: PieceSet | undefined,
  onChoose: (set: PieceSet | null) => void,
): HTMLElement {
  return field(
    text('field_set'),
    choices<PieceSet | null>(
      [
        { value: null, label: text('set_none'), content: text('set_none') },
        ...PIECE_SETS.map((set) => ({ value: set, label: setName(set), content: setName(set) })),
      ],
      current ?? null,
      onChoose,
    ),
    text('set_hint'),
  );
}
