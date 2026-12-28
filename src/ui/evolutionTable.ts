import { text } from '../content/text/texts.ts';
import { LAST_FACE, refilled } from '../core/gems/merging.ts';
import { button, element } from './dom.ts';
import { selectList, stepper } from './formControls.ts';

const SPLIT_SHARE = 3;

interface EvolutionRow {
  readonly from: number;
  readonly to: number;
  readonly into: string;
}

interface EvolutionOption {
  readonly id: string;
  readonly name: string;
  readonly rarity: number;
}

export function evolutionTable(
  options: readonly EvolutionOption[],
  evolutions: readonly EvolutionRow[],
  setRows: (rows: EvolutionRow[]) => void,
): HTMLElement {
  const rows = [...evolutions].sort((a, b) => a.from - b.from);
  const lines = rows.map((row, index) => {
    const pick = selectList(
      text('evolution_gem'),
      options.map((option) => ({
        value: option.id,
        label: `${option.name} · ${text('rarity', { value: option.rarity })}`,
      })),
      row.into,
      (into) => setRows(rows.map((each, at) => (at === index ? { ...each, into } : each))),
    );
    const next = rows[index + 1];
    const upTo = next
      ? [
          stepper(text('evolution_up_to'), row.to, row.from, next.to - 1, (to) =>
            setRows(
              rows.map((each, at) => {
                if (at === index) {
                  return { ...each, to };
                }
                return at === index + 1 ? { ...each, from: to + 1 } : each;
              }),
            ),
          ),
        ]
      : [];
    const remove =
      rows.length > 1
        ? [
            (() => {
              const removing = button('round-button', text('evolution_remove'), () =>
                setRows(refilled(rows.filter((_, at) => at !== index))),
              );
              removing.textContent = '×';
              return removing;
            })(),
          ]
        : [];
    return element('div', 'evolution__row', [
      element('span', 'evolution__range', [
        text('evolution_range', { from: row.from, to: row.to }),
      ]),
      pick,
      ...upTo,
      ...remove,
    ]);
  });
  const last = rows[rows.length - 1];
  const add = button('text-button', text('evolution_add'), () => {
    if (!last) {
      return;
    }
    const from = Math.max(last.from + 1, last.to - SPLIT_SHARE + 1);
    const unused = options.find((option) => !rows.some((row) => row.into === option.id));
    setRows([
      ...rows.slice(0, -1),
      { ...last, to: from - 1 },
      { from, to: LAST_FACE, into: unused?.id ?? last.into },
    ]);
  });
  add.textContent = `+ ${text('evolution_add')}`;
  add.disabled = !last || last.to - last.from < 1;
  return element('div', 'evolution__table', [...lines, add]);
}
