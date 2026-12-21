import JSZip from 'jszip';
import { marked } from 'marked';
import type { PreviewKind } from '../data/templates';

export interface WorkspaceFile {
  id: string;
  name: string;
  content: string;
  preview: PreviewKind;
  templateId?: string;
  updatedAt: number;
}

export interface ExportOptions {
  lineEnding: 'LF' | 'CRLF';
  bom: boolean;
}

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = { lineEnding: 'LF', bom: false };

export function getExtension(name: string): string {
  const base = name.split('/').pop() ?? name;
  // Con ".env" o ".gitignore" il primo punto fa parte del nome, non è un
  // separatore: l'estensione esiste solo se il punto non è iniziale.
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot + 1).toLowerCase();
}

export function getBaseName(name: string): string {
  return name.split('/').pop() ?? name;
}

export function isHiddenFile(name: string): boolean {
  return getBaseName(name).startsWith('.');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const MIME_MAP: Record<string, string> = {
  txt: 'text/plain', md: 'text/markdown', json: 'application/json', jsonc: 'application/json',
  webmanifest: 'application/manifest+json', html: 'text/html', htm: 'text/html',
  css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', cjs: 'text/javascript',
  ts: 'text/typescript', tsx: 'text/typescript', jsx: 'text/javascript',
  xml: 'application/xml', plist: 'application/xml', svg: 'image/svg+xml',
  csv: 'text/csv', tsv: 'text/tab-separated-values', yaml: 'text/yaml', yml: 'text/yaml',
  sh: 'text/x-shellscript', bash: 'text/x-shellscript', zsh: 'text/x-shellscript',
  py: 'text/x-python', rb: 'text/x-ruby', php: 'text/x-php', java: 'text/x-java-source',
  c: 'text/x-c', h: 'text/x-c', cpp: 'text/x-c++', cs: 'text/plain', go: 'text/plain',
  rs: 'text/plain', swift: 'text/plain', kt: 'text/plain', sql: 'application/sql',
  bat: 'application/x-bat', cmd: 'application/x-bat', ps1: 'text/plain',
  vbs: 'text/vbscript', reg: 'text/plain', ini: 'text/plain', toml: 'text/plain',
  conf: 'text/plain', log: 'text/plain', env: 'text/plain', gitignore: 'text/plain',
  htaccess: 'text/plain', ics: 'text/calendar', vcf: 'text/vcard', srt: 'text/plain',
  rtf: 'application/rtf', makefile: 'text/x-makefile', dockerfile: 'text/plain',
};

export function getMimeType(name: string): string {
  const ext = getExtension(name);
  if (!ext) {
    const lower = getBaseName(name).toLowerCase();
    return MIME_MAP[lower] ?? 'text/plain';
  }
  return MIME_MAP[ext] ?? 'text/plain';
}

/** Applica fine riga e BOM prima del download. */
export function prepareContent(content: string, options: ExportOptions): string {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const withEol = options.lineEnding === 'CRLF' ? normalized.replace(/\n/g, '\r\n') : normalized;
  return options.bom ? `\uFEFF${withEol}` : withEol;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadFile(file: WorkspaceFile, options: ExportOptions): void {
  const text = prepareContent(file.content, options);
  const blob = new Blob([text], { type: `${getMimeType(file.name)};charset=utf-8` });
  triggerBlobDownload(blob, getBaseName(file.name));
}

export async function downloadZip(files: WorkspaceFile[], options: ExportOptions): Promise<void> {
  const zip = new JSZip();
  const used = new Set<string>();
  for (const file of files) {
    let path = file.name.trim().replace(/^\/+/, '').replace(/\\/g, '/');
    if (!path) path = 'senza-nome.txt';
    if (used.has(path.toLowerCase())) {
      const dot = path.lastIndexOf('.');
      const stem = dot > 0 ? path.slice(0, dot) : path;
      const ext = dot > 0 ? path.slice(dot) : '';
      let i = 2;
      while (used.has(`${stem}-${i}${ext}`.toLowerCase())) i++;
      path = `${stem}-${i}${ext}`;
    }
    used.add(path.toLowerCase());
    zip.file(path, prepareContent(file.content, options));
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  triggerBlobDownload(blob, 'fileforge-progetto.zip');
}

/** Parser CSV/TSV minimale con supporto virgolette doppie. */
export function parseDelimited(content: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (quoted) {
      if (ch === '"' && content[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(field); field = '';
    } else if (ch === '\n') {
      row.push(field); rows.push(row); row = []; field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function parseIcs(content: string): { title: string; rows: [string, string][] } {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const unfolded: string[] = [];
  for (const line of lines) {
    if ((line.startsWith(' ') || line.startsWith('\t')) && unfolded.length) {
      unfolded[unfolded.length - 1] += line.slice(1);
    } else unfolded.push(line);
  }
  const keys: Record<string, string> = {
    SUMMARY: 'Titolo', DTSTART: 'Inizio', DTEND: 'Fine', LOCATION: 'Luogo',
    DESCRIPTION: 'Descrizione', STATUS: 'Stato', UID: 'UID', DTSTAMP: 'Creato il',
  };
  const rows: [string, string][] = [];
  for (const line of unfolded) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(';')[0].toUpperCase();
    if (keys[key]) rows.push([keys[key], line.slice(idx + 1)]);
  }
  const title = rows.find(([k]) => k === 'Titolo')?.[1] ?? 'Evento calendario';
  return { title, rows };
}

export function parseVcf(content: string): { title: string; rows: [string, string][] } {
  const keys: Record<string, string> = {
    FN: 'Nome', N: 'Cognome / Nome', ORG: 'Azienda', TITLE: 'Ruolo',
    TEL: 'Telefono', EMAIL: 'Email', URL: 'Sito web', NOTE: 'Note', ADR: 'Indirizzo',
  };
  const rows: [string, string][] = [];
  for (const line of content.split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).split(';')[0].toUpperCase();
    if (keys[key]) rows.push([keys[key], line.slice(idx + 1)]);
  }
  const title = rows.find(([k]) => k === 'Nome')?.[1] ?? 'Contatto';
  return { title, rows };
}

export function formatJson(content: string): { ok: true; formatted: string } | { ok: false; error: string } {
  try {
    return { ok: true, formatted: JSON.stringify(JSON.parse(content), null, 2) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON non valido' };
  }
}

export function renderMarkdown(content: string): string {
  const raw = marked.parse(content, { async: false, gfm: true, breaks: true }) as string;
  return raw.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/ on\w+="[^"]*"/gi, '');
}

/** Riconosce i file che uno smartphone tende a non saper creare. */
export function isSmartphoneTricky(name: string): boolean {
  const base = getBaseName(name).toLowerCase();
  if (base.startsWith('.') || !base.includes('.')) return true;
  const tricky = new Set([
    'sh', 'bash', 'zsh', 'bat', 'cmd', 'ps1', 'vbs', 'reg', 'command', 'desktop', 'plist',
    'gitignore', 'dockerignore', 'htaccess', 'env', 'editorconfig', 'npmrc', 'makefile',
    'dockerfile', 'toml', 'ini', 'conf', 'ics', 'vcf', 'srt', 'sql', 'yml', 'yaml', 'rtf',
  ]);
  return tricky.has(getExtension(base));
}
