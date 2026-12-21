import { describe, expect, it } from 'vitest';
import {
  formatJson,
  getBaseName,
  getExtension,
  getMimeType,
  isHiddenFile,
  isSmartphoneTricky,
  parseDelimited,
  parseIcs,
  parseVcf,
  prepareContent,
  renderMarkdown,
} from './fileUtils';

describe('fileUtils: nomi ed estensioni', () => {
  it('estrae estensione e nome base correttamente anche in percorsi annidati', () => {
    expect(getExtension('.github/workflows/ci.yml')).toBe('yml');
    expect(getBaseName('.github/workflows/ci.yml')).toBe('ci.yml');
    expect(getExtension('Makefile')).toBe('');
    expect(getExtension('.gitignore')).toBe('');
    expect(getExtension('README')).toBe('');
    expect(getExtension('Dockerfile')).toBe('');
    expect(getExtension('archive.tar.gz')).toBe('gz');
  });

  it('riconosce i dotfile come nascosti', () => {
    expect(isHiddenFile('.env')).toBe(true);
    expect(isHiddenFile('src/.env')).toBe(true);
    expect(isHiddenFile('env')).toBe(false);
  });

  it('segala le estensioni problematiche su smartphone', () => {
    expect(isSmartphoneTricky('.gitignore')).toBe(true);
    expect(isSmartphoneTricky('script.sh')).toBe(true);
    expect(isSmartphoneTricky('Makefile')).toBe(true);
    expect(isSmartphoneTricky('app.js')).toBe(false);
  });

  it('miprotegge i MIME type comuni', () => {
    expect(getMimeType('index.html')).toBe('text/html');
    expect(getMimeType('.env')).toBe('text/plain');
    expect(getMimeType('file.unknownext')).toBe('text/plain');
  });
});

describe('fileUtils: export', () => {
  it('normalizza i fine riga e applica il BOM', () => {
    expect(prepareContent('a\r\nb', { lineEnding: 'LF', bom: false })).toBe('a\nb');
    expect(prepareContent('a\nb', { lineEnding: 'CRLF', bom: false })).toBe('a\r\nb');
    expect(prepareContent('a\nb', { lineEnding: 'LF', bom: true }).startsWith('\uFEFF')).toBe(true);
  });

  it('formatta JSON valido e riporta errore per JSON invalido', () => {
    expect(formatJson('{"a":1}').ok).toBe(true);
    expect(formatJson('{"a":1}')).toMatchObject({ ok: true, formatted: '{\n  "a": 1\n}' });
    const bad = formatJson('{a:1}');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.length).toBeGreaterThan(0);
  });
});

describe('fileUtils: parser', () => {
  it('gestisce virgolette annidate e righe multiple', () => {
    const rows = parseDelimited('a,"b,c"\r\n"d""e",f');
    expect(rows).toEqual([
      ['a', 'b,c'],
      ['d"e', 'f'],
    ]);
  });

  it('salta righe vuote', () => {
    expect(parseDelimited('a,b\n\nc,d\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('parsa .ics con righe foldate', () => {
    const parsed = parseIcs('BEGIN:VCALENDAR\nSUMMARY:Evento\nLOCATION:Roma\nEND:VCALENDAR');
    expect(parsed.title).toBe('Evento');
    expect(parsed.rows).toContainEqual(['Luogo', 'Roma']);
  });

  it('parsa .vcf', () => {
    const parsed = parseVcf('BEGIN:VCARD\nFN:Mario Rossi\nTEL:+39 333\nEND:VCARD');
    expect(parsed.title).toBe('Mario Rossi');
    expect(parsed.rows).toContainEqual(['Telefono', '+39 333']);
  });
});

describe('fileUtils: markdown', () => {
  it('renderizza il Markdown con GFM', () => {
    const html = renderMarkdown('# Titolo\n\nun **grassetto** e [link](https://example.com)');
    expect(html).toContain('<h1');
    expect(html).toContain('<strong>grassetto</strong>');
    expect(html).toContain('href="https://example.com"');
  });

  it('rimuove script e handler inline (XSS)', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror="alert(2)">');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
  });
});