const LUMA_RED = 0.213;
const LUMA_GREEN = 0.715;
const LUMA_BLUE = 0.072;

function hueMatrix(degrees: number): number[] {
  const turn = (degrees * Math.PI) / 180;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return [
    LUMA_RED + cos * (1 - LUMA_RED) - sin * LUMA_RED,
    LUMA_GREEN - cos * LUMA_GREEN - sin * LUMA_GREEN,
    LUMA_BLUE - cos * LUMA_BLUE + sin * (1 - LUMA_BLUE),
    LUMA_RED - cos * LUMA_RED + sin * 0.143,
    LUMA_GREEN + cos * (1 - LUMA_GREEN) + sin * 0.14,
    LUMA_BLUE - cos * LUMA_BLUE - sin * 0.283,
    LUMA_RED - cos * LUMA_RED - sin * (1 - LUMA_RED),
    LUMA_GREEN - cos * LUMA_GREEN + sin * LUMA_GREEN,
    LUMA_BLUE + cos * (1 - LUMA_BLUE) + sin * LUMA_BLUE,
  ];
}

export function hueRotated(pixels: Uint8ClampedArray, degrees: number): Uint8ClampedArray {
  const [rr = 1, rg = 0, rb = 0, gr = 0, gg = 1, gb = 0, br = 0, bg = 0, bb = 1] =
    hueMatrix(degrees);
  const out = new Uint8ClampedArray(pixels.length);
  for (let at = 0; at < pixels.length; at += 4) {
    const red = pixels[at] ?? 0;
    const green = pixels[at + 1] ?? 0;
    const blue = pixels[at + 2] ?? 0;
    out[at] = red * rr + green * rg + blue * rb;
    out[at + 1] = red * gr + green * gg + blue * gb;
    out[at + 2] = red * br + green * bg + blue * bb;
    out[at + 3] = pixels[at + 3] ?? 0;
  }
  return out;
}
