import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const PROTECTED_BRANCHES = ['dev', 'main'];

function isProtected(branch: string): boolean {
  return PROTECTED_BRANCHES.includes(branch);
}

function currentBranch(): string {
  return execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
}

function pushedBranches(): string[] {
  return readFileSync(0, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/)[2])
    .filter((ref): ref is string => Boolean(ref))
    .map((ref) => ref.replace(/^refs\/heads\//, ''));
}

const mode = process.argv[2];
const blocked =
  mode === 'push' ? pushedBranches().filter(isProtected) : [currentBranch()].filter(isProtected);

if (blocked.length > 0) {
  const action = mode === 'push' ? 'push to' : mode === 'merge' ? 'merge into' : 'commit on';
  console.error(`\n✖ You can't ${action} ${blocked.join(', ')} directly.\n`);
  console.error('  Work on a branch made from dev and open a PR:');
  console.error('    git switch -c added/my-change\n');
  console.error('  See CODE_GUIDELINES.md for details.\n');
  process.exit(1);
}
