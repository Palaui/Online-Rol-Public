import catalan from './ca.json' with { type: 'json' };

export type TextKey = keyof typeof catalan;

const TEXTS: Readonly<Record<TextKey, string>> = catalan;

export function text(key: TextKey, values: Readonly<Record<string, string | number>> = {}): string {
  return TEXTS[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in values ? String(values[name]) : whole,
  );
}
