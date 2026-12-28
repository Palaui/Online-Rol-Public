import type { Decision } from '../core/decisions/decisions.ts';

export const SAMPLE_DECISIONS: readonly Decision[] = [
  {
    id: 'decision_ferran_deal',
    question:
      'A l’entrada de la Mina Vella, en Ferran i els desertors us barren el pas i us ofereixen un tracte. Què feu?',
    status: 'draft',
    votes: {},
    opens: { kind: 'reach', place: 'place_old_mine' },
    options: [
      {
        id: 'deal',
        text: 'Fer el tracte: us deixen passar i la seva gent marxa de la mina.',
        effects: {
          removeFoes: { map: 'map_old_mine', templates: ['monster_bandit', 'monster_slinger'] },
        },
      },
      {
        id: 'fight',
        text: 'Rebutjar-lo: si no s’aparten, us obrireu pas a la força.',
      },
    ],
  },
  {
    id: 'decision_vein_heart',
    question: 'El Cor de la Vena és vençut i la màquina dels Teixidors encara batega. Què en feu?',
    status: 'draft',
    votes: {},
    opens: { kind: 'beaten', template: 'monster_vein_heart' },
    options: [
      {
        id: 'use',
        text: 'Fer-la servir: treure el poder de la vena per a nosaltres.',
        reputation: { order: 30, balance: -15, rupture: -15, vein: -30 },
      },
      {
        id: 'stop',
        text: 'Aturar-la a poc a poc, perquè la vena torni a l’equilibri.',
        reputation: { balance: 30, order: -20, vein: 25 },
      },
      {
        id: 'break',
        text: 'Trencar-la del tot, encara que la vena de la vall s’afebleixi.',
        reputation: { rupture: 30, order: -30, balance: -10, vein: -10 },
      },
    ],
  },
  {
    id: 'decision_engolidor_side',
    question: 'Abans de baixar al llac de l’Engolidor: amb qui aneu?',
    status: 'draft',
    votes: {},
    opens: { kind: 'seen', map: 'map_old_mine', tile: { x: 34, y: 24 } },
    options: [
      {
        id: 'order',
        text: 'Amb l’Ordre de la Vena: matar el Bevedor i tornar l’aigua al riu.',
        reputation: { order: 20, rupture: -15 },
      },
      {
        id: 'balance',
        text: 'Amb l’Equilibri: vèncer-lo però no matar-lo, perquè la vena torni al cicle.',
        reputation: { balance: 20, order: -5 },
      },
      {
        id: 'rupture',
        text: 'Amb els Rupturistes: protegir l’Engolidor dels soldats de l’Ordre.',
        reputation: { rupture: 20, order: -25, vein: 10 },
        effects: {
          exitTo: {
            map: 'map_old_mine',
            from: 'map_old_mine_lake',
            to: 'map_old_mine_lake_order',
          },
          veinMood: 'weak',
        },
      },
    ],
  },
  {
    id: 'decision_engolidor_end',
    question: 'L’Engolidor jau vençut a l’aigua. El remateu?',
    status: 'draft',
    votes: {},
    opens: { kind: 'beaten', template: 'monster_engolidor' },
    options: [
      {
        id: 'finish',
        text: 'Rematar-lo: la vall no pot córrer el risc.',
        reputation: { order: 15, balance: -15, vein: -20 },
        effects: { veinMood: 'overloaded' },
      },
      {
        id: 'spare',
        text: 'Deixar-lo viure, afeblit, i que la vena torni al seu cicle.',
        reputation: { balance: 20, order: -15, vein: 20 },
        effects: { veinMood: 'healing' },
      },
    ],
  },
];
