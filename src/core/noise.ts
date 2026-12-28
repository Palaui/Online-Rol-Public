export function hash(x: number, y: number, salt: number): number {
  let value = Math.imul(x * 374761393 + y * 668265263 + salt * 2147483647, 1274126177);
  value ^= value >>> 13;
  value = Math.imul(value, 1103515245);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
