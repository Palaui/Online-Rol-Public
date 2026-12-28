const COUNTING_KEYS = ['index', 'slot', 'item', 'face', 'skill', 'x', 'y', 'copies', 'count'];
const LONGEST_TEXT = 5000;
const DEEPEST = 8;

function fits(value: unknown, key: string, depth: number): boolean {
  if (depth > DEEPEST) {
    return false;
  }
  if (typeof value === 'string') {
    return value.length <= LONGEST_TEXT && !COUNTING_KEYS.includes(key);
  }
  if (typeof value === 'number') {
    return (
      Number.isFinite(value) &&
      (!COUNTING_KEYS.includes(key) || (Number.isInteger(value) && value >= 0))
    );
  }
  if (value === null || value === undefined || typeof value === 'boolean') {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every((each) => fits(each, key, depth + 1));
  }
  if (typeof value === 'object') {
    return Object.entries(value).every(([inner, each]) => fits(each, inner, depth + 1));
  }
  return false;
}

export function actionShapeFits(action: unknown): boolean {
  return typeof action === 'object' && action !== null && fits(action, '', 0);
}
