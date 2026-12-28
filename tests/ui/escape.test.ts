import { describe, expect, it } from 'vitest';
import { escapedHtml } from '../../src/ui/dom.ts';

describe('names shown as HTML (Screens 1.1)', () => {
  it('are escaped so a name cannot add markup', () => {
    expect(escapedHtml('<img src=x onerror="a">')).toBe('&#60;img src=x onerror=&#34;a&#34;&#62;');
    expect(escapedHtml('L’Engolidor & cia')).toBe('L’Engolidor &#38; cia');
  });
});
