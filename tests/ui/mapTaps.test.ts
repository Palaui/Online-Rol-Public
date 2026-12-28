import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/ui/sheet.css', 'utf-8');

describe('map screens (Screens 6, 7)', () => {
  it('let taps and the mouse wheel through the overlay to the map, but not past its panels', () => {
    expect(css).toMatch(/#ui\s*\{[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/#ui\.ui--map\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.catalogue\s*\{[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/\.map-toolbar\s*\{[^}]*pointer-events:\s*auto/);
    expect(css).toMatch(/\.master-prompts\s*\{[^}]*pointer-events:\s*auto/);
  });
});
