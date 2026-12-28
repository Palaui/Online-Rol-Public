import { readFileSync } from 'node:fs';

const TYPES = ['Added', 'Changed', 'Fixed', 'Removed', 'Refactored', 'Bumped'];
const MAX_LENGTH = 72;

const COMMIT_PATTERN = new RegExp(`^(${TYPES.join('|')}) - [A-Z0-9].*[^.]$`);
const RELEASE_PATTERN = /^Release - ([SAB] 0|G 1)\.\d+\.\d+$/;
const GIT_GENERATED_PATTERN = /^(Merge |Revert "|fixup! |squash! )/;

const messageFile = process.argv[2];
if (!messageFile) {
  console.error('Usage: node scripts/check-commit-msg.ts <message-file>');
  process.exit(1);
}

const subject = (readFileSync(messageFile, 'utf8').split(/\r?\n/)[0] ?? '').trim();

const isValid =
  GIT_GENERATED_PATTERN.test(subject) ||
  RELEASE_PATTERN.test(subject) ||
  (COMMIT_PATTERN.test(subject) && subject.length <= MAX_LENGTH);

if (!isValid) {
  console.error(`\n✖ Invalid commit message: "${subject}"\n`);
  console.error('  Expected: <Type> - <Short description>');
  console.error(`  Types:    ${TYPES.join(', ')}`);
  console.error(
    `  Rules:    capital letter after " - ", no trailing period, max ${MAX_LENGTH} chars`,
  );
  console.error('  Example:  Added - Player jump\n');
  console.error('  See CODE_GUIDELINES.md for details.\n');
  process.exit(1);
}
