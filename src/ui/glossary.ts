import { type TextKey, text } from '../content/text/texts.ts';
import { GEM_TYPES, SKILL_AREAS, SKILL_EFFECTS, STATS } from '../core/gems/gems.ts';
import { element, textButton } from './dom.ts';

interface Term {
  readonly id: string;
  readonly labels: readonly string[];
  readonly about: string;
}

interface TermMatch {
  readonly start: number;
  readonly end: number;
  readonly term: Term;
}

const STAT_LABELS: Readonly<Record<(typeof STATS)[number], TextKey>> = {
  health: 'stat_health',
  movement: 'stat_movement',
  armourClass: 'stat_armourClass',
  damage: 'stat_damage',
  meleeDamage: 'stat_meleeDamage',
  rangedDamage: 'stat_rangedDamage',
  magicDamage: 'stat_magicDamage',
  damageReduction: 'stat_damageReduction',
  armourClassReduction: 'stat_armourClassReduction',
  initiative: 'stat_initiative',
  perception: 'stat_perception',
};

function term(id: string, labels: readonly TextKey[], about: TextKey): Term {
  return { id, labels: labels.map((label) => text(label)), about: text(about) };
}

function buildTerms(): Term[] {
  return [
    ...SKILL_EFFECTS.map((effect) =>
      term(`effect_${effect}`, [`effect_${effect}`], `effect_about_${effect}`),
    ),
    ...SKILL_AREAS.map((area) => term(`area_${area}`, [`area_${area}`], `term_about_area_${area}`)),
    ...STATS.map((stat) => term(`stat_${stat}`, [STAT_LABELS[stat]], `term_about_${stat}`)),
    ...GEM_TYPES.map((type) => term(`type_${type}`, [`type_${type}`], `term_about_${type}`)),
    term('affects', ['term_label_affects'], 'term_about_affects'),
    term('cooldown', ['term_label_cooldown', 'skill_every_turn'], 'term_about_cooldown'),
    term('range', ['term_label_range'], 'term_about_range'),
    term('attack', ['term_label_attack'], 'term_about_attack'),
    term('rarity', ['term_label_rarity'], 'term_about_rarity'),
    term('merge', ['term_label_merge', 'no_evolution'], 'term_about_merge'),
    term('device', ['device'], 'term_about_device'),
    term('fixed', ['gem_fixed', 'gem_extractable'], 'term_about_fixed'),
  ];
}

let known: {
  readonly terms: Term[];
  readonly pattern: RegExp;
  readonly byLabel: Map<string, Term>;
} | null = null;

function glossary() {
  if (!known) {
    const terms = buildTerms();
    const byLabel = new Map(
      terms.flatMap((each) => each.labels.map((label) => [label, each] as const)),
    );
    const labels = [...byLabel.keys()]
      .sort((a, b) => b.length - a.length)
      .map((label) => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${labels.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
    known = { terms, pattern, byLabel };
  }
  return known;
}

export function glossaryTerms(): readonly Term[] {
  return glossary().terms;
}

export function termMatches(words: string): TermMatch[] {
  const { pattern, byLabel } = glossary();
  return [...words.matchAll(pattern)].flatMap((match) => {
    const found = byLabel.get(match[0]);
    return found && match.index !== undefined
      ? [{ start: match.index, end: match.index + match[0].length, term: found }]
      : [];
  });
}

function openTerm(label: string, about: string): void {
  document.querySelector('.term-popup')?.remove();
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      close();
    }
  };
  const done = textButton('text-button text-button--primary', text('term_close'), close);
  const overlay = element('div', 'term-popup', [
    element('div', 'term-popup__card', [
      element('h3', 'term-popup__title', [label]),
      element('p', 'term-popup__about', [about]),
      done,
    ]),
  ]);
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', label);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  document.addEventListener('keydown', onKey);
  (document.getElementById('ui') ?? document.body).append(overlay);
  done.focus();
}

function termLink(label: string, found: Term): HTMLElement {
  const link = element('span', 'term', [label]);
  link.setAttribute('role', 'button');
  link.tabIndex = 0;
  link.setAttribute('aria-label', text('term_open', { name: label }));
  const show = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
    openTerm(label, found.about);
  };
  link.addEventListener('click', show);
  link.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      show(event);
    }
  });
  return link;
}

export function linkTerms(words: string): (Node | string)[] {
  const parts: (Node | string)[] = [];
  let at = 0;
  for (const match of termMatches(words)) {
    if (match.start > at) {
      parts.push(words.slice(at, match.start));
    }
    parts.push(termLink(words.slice(match.start, match.end), match.term));
    at = match.end;
  }
  if (at < words.length) {
    parts.push(words.slice(at));
  }
  return parts;
}
