import { type TextKey, text } from '../content/text/texts.ts';

type CodeOf<Key> = Key extends `problem_${infer Code}` ? Code : never;

export type ProblemCode = CodeOf<TextKey>;

export function problemText(problem: ProblemCode): string {
  return text(`problem_${problem}`);
}
