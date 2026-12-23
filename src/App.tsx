import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, Code2, Columns2, Copy, Download, Eye, EyeOff, FileCode2, FilePlus2, FolderArchive,
  LayoutGrid, Search, Sparkles, Wand2, X, MoreVertical, Trash2,
} from 'lucide-react';
import CodeEditor from './components/CodeEditor';
import Preview from './components/Preview';
import ProjectPanel from './components/ProjectPanel';
import TemplateSidebar from './components/TemplateSidebar';
import { TEMPLATES, inferPreviewKind, type FileTemplate } from './data/templates';
import {
  DEFAULT_EXPORT_OPTIONS, downloadFile, downloadZip, formatBytes, formatJson,
  getBaseName, getExtension, isHiddenFile, isSmartphoneTricky,
  type ExportOptions, type WorkspaceFile,
} from './utils/fileUtils';

const STORAGE_FILES = 'fileforge.v1.files';
const STORAGE_ACTIVE = 'fileforge.v1.active';
const STORAGE_OPTIONS = 'fileforge.v1.options';

const MAX_STORED_BYTES = 2 * 1024 * 1024;

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : `f-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function starterContent(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.sh') || lower.endsWith('.bash') || lower.endsWith('.zsh') || lower.endsWith('.command')) {
    return '#!/usr/bin/env bash\nset -euo pipefail\n\n';
  }
  if (lower.endsWith('.py')) return '#!/usr/bin/env python3\n\n';
  if (lower.endsWith('.bat') || lower.endsWith('.cmd')) return '@echo off\nchcp 65001 >nul\n\n';
  if (lower.endsWith('.ps1')) return '#requires -Version 5.1\n$ErrorActionPreference = "Stop"\n\n';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return '<!doctype html>\n<html lang="it">\n<head>\n  <meta charset="UTF-8" />\n  <title>Nuova pagina</title>\n</head>\n<body>\n  <h1>Ciao!</h1>\n</body>\n</html>\n';
  }
  return '';
}

function initialFiles(): WorkspaceFile[] {
  const now = Date.now();
  return ['html', 'gitignore'].map((id, i) => {
    const t = TEMPLATES.find((item) => item.id === id)!;
    return {
      id: uid(),
      name: t.filename,
      content: t.content,
      preview: t.preview,
      templateId: t.id,
      updatedAt: now - i,
    };
  });
}

function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const SNIPPETS = [
  { label: 'Shebang Bash', text: '#!/usr/bin/env bash\nset -euo pipefail\n\n' },
  { label: 'Intestazione licenza', text: '/*\n * Copyright (c) ' + new Date().getFullYear() + '\n * MIT License\n */\n\n' },
  { label: 'Blocco TODO', text: '// TODO: ' },
  { label: 'Data e ora', text: () => new Date().toLocaleString('it-IT') },
];

export default function App() {
  const [files, setFiles] = useState<WorkspaceFile[]>(() => {
    const stored = loadState<WorkspaceFile[]>(STORAGE_FILES, []);
    return Array.isArray(stored) && stored.length > 0 ? stored : initialFiles();
  });
  const [activeId, setActiveId] = useState<string>(() => loadState<string>(STORAGE_ACTIVE, ''));
  const [options, setOptions] = useState<ExportOptions>(() => loadState<ExportOptions>(STORAGE_OPTIONS, DEFAULT_EXPORT_OPTIONS));
  const [mobileView, setMobileView] = useState<'templates' | 'editor' | 'project'>('editor');
  const [editorMode, setEditorMode] = useState<'edit' | 'preview' | 'split'>(
    () => (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'split' : 'edit'),
  );
  const [snippetOpen, setSnippetOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pending = useRef(false);

  const active = useMemo(
    () => files.find((f) => f.id === activeId) ?? files[0],
    [files, activeId],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  const persist = useCallback((nextFiles: WorkspaceFile[], nextActive: string, nextOptions: ExportOptions) => {
    const totalBytes = nextFiles.reduce((sum, f) => sum + new TextEncoder().encode(f.content).length, 0);
    if (totalBytes > MAX_STORED_BYTES) {
      pending.current = true;
      showToast(`Progetto troppo grande (${formatBytes(totalBytes)}): salva in ZIP e controlla il browser`);
      return false;
    }
    try {
      localStorage.setItem(STORAGE_FILES, JSON.stringify(nextFiles));
      localStorage.setItem(STORAGE_ACTIVE, nextActive);
      localStorage.setItem(STORAGE_OPTIONS, JSON.stringify(nextOptions));
      pending.current = false;
      return true;
    } catch {
      pending.current = false;
      showToast('Spazio del browser esaurito: esporta i file in ZIP');
      return false;
    }
  }, [showToast]);

  useEffect(() => {
    if (pending.current) {
      const clean = files.every((f) => !f.content) && files.length <= 1;
      if (clean) pending.current = false;
      else return;
    }
    persist(files, active?.id ?? '', options);
  }, [files, active?.id, options, persist]);

  const createFile = useCallback((name: string, content: string, preview: ReturnType<typeof inferPreviewKind>, templateId?: string) => {
    const file: WorkspaceFile = { id: uid(), name, content, preview, templateId, updatedAt: Date.now() };
    setFiles((prev) => [...prev, file]);
    setActiveId(file.id);
    setMobileView('editor');
    return file;
  }, []);

  const openTemplate = (t: FileTemplate) => {
    const existing = files.find((f) => f.templateId === t.id);
    if (existing) {
      setActiveId(existing.id);
      setMobileView('editor');
      showToast(`${t.name} è già nel progetto`);
      return;
    }
    createFile(t.filename, t.content, t.preview, t.id);
    showToast(`Aggiunto ${t.name}`);
  };

  const createCustom = (rawName: string) => {
    const name = rawName.trim().replace(/^\/+/, '').replace(/\\/g, '/');
    if (!name || name.includes('..') || name.startsWith('/') || /^[\\/]/.test(name)) {
      showToast('Nome file non valido: niente percorsi assoluti o ..');
      return;
    }
    if (files.some((f) => f.name === name)) {
      showToast(`${getBaseName(name)} è già nel progetto`);
      setActiveId(files.find((f) => f.name === name)!.id);
      setMobileView('editor');
      return;
    }
    createFile(name, starterContent(name), inferPreviewKind(name));
    showToast(`Creato ${getBaseName(name)}`);
  };

  const addBlank = () => {
    let n = files.filter((f) => f.name.startsWith('nuovo-file-')).length + 1;
    let name = `nuovo-file-${n}.txt`;
    while (files.some((f) => f.name === name)) { n++; name = `nuovo-file-${n}.txt`; }
    createFile(name, '', 'text');
    showToast('Nuovo file vuoto creato');
  };

  const updateActive = (patch: Partial<WorkspaceFile>) => {
    if (!active) return;
    setFiles((prev) => prev.map((f) => {
      if (f.id !== active.id) return f;
      const next = { ...f, ...patch, updatedAt: Date.now() };
      if (patch.name !== undefined) next.preview = inferPreviewKind(next.name);
      return next;
    }));
  };

  const deleteFile = (id: string) => {
    setFiles((prev) => {
      const remaining = prev.filter((f) => f.id !== id);
      if (remaining.length === 0) {
        const blank: WorkspaceFile = {
          id: uid(), name: 'appunti.txt', content: '', preview: 'text', updatedAt: Date.now(),
        };
        setActiveId(blank.id);
        return [blank];
      }
      if (active?.id === id) setActiveId(remaining[0].id);
      return remaining;
    });
    showToast('File rimosso dal progetto');
  };

  const handleDownloadActive = useCallback(() => {
    if (!active) return;
    downloadFile(active, options);
    showToast(`Scaricato ${getBaseName(active.name)}`);
  }, [active, options, showToast]);

  const handleDownloadZip = async () => {
    if (files.length === 0) return;
    setExporting(true);
    try {
      await downloadZip(files, options);
      showToast(`ZIP pronto con ${files.length} ${files.length === 1 ? 'file' : 'file'}`);
    } catch {
      showToast('Errore durante la creazione dello ZIP');
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        if ((e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        handleDownloadActive();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleDownloadActive]);

  const handleFormatJson = () => {
    if (!active) return;
    if (active.preview !== 'json') {
      showToast('Solo i file JSON possono essere formattati');
      return;
    }
    const res = formatJson(active.content);
    if (res.ok) {
      updateActive({ content: res.formatted });
      showToast('JSON formattato');
    } else {
      showToast(`JSON non valido: ${res.error}`);
    }
  };

  const handleCopy = async () => {
    if (!active) return;
    const fallback = () => {
      const ta = textareaRef.current;
      if (!ta) { showToast('Copia non disponibile in questo browser'); return; }
      ta.focus();
      ta.select();
      document.execCommand('copy');
      showToast('Contenuto copiato negli appunti');
    };
    try {
      await navigator.clipboard.writeText(active.content);
      showToast('Contenuto copiato negli appunti');
    } catch {
      fallback();
    }
  };

  const insertSnippet = (text: string) => {
    if (!active) return;
    const ta = textareaRef.current;
    if (ta && editorMode !== 'preview') {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = active.content.slice(0, start) + text + active.content.slice(end);
      updateActive({ content: next });
      requestAnimationFrame(() => {
        ta.focus();
        ta.setSelectionRange(start + text.length, start + text.length);
      });
    } else {
      updateActive({ content: active.content + (active.content && !active.content.endsWith('\n') ? '\n' : '') + text });
    }
    setSnippetOpen(false);
    showToast('Snippet inserito');
  };

  const bytes = active ? new TextEncoder().encode(active.content).length : 0;
  const lines = active ? (active.content ? active.content.split('\n').length : 0) : 0;

  /* ──────────────────────────────────────────────────────────────
     DESKTOP: layout 3 colonne (sidebar templates, editor centrale, project)
     ────────────────────────────────────────────────────────────── */
  const desktopLayout = (
    <>
      <aside className="flex min-w-[260px] shrink-0 border-r border-line lg:flex">
        <TemplateSidebar
          onCreateFromTemplate={openTemplate}
          onCreateCustom={createCustom}
          activeTemplateId={active?.templateId}
        />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col lg:flex">
        <div className="flex h-10 shrink-0 items-center border-b border-line bg-[#0e121a]">
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto">
            {files.map((f) => {
              const isActive = f.id === active?.id;
              return (
                <div
                  key={f.id}
                  className={`group flex h-10 shrink-0 items-center gap-1.5 border-r border-line px-3 transition ${
                    isActive ? 'border-t-2 border-t-amber bg-panel text-white' : 'text-mute hover:bg-elev/60 hover:text-soft'
                  }`}
                >
                  <button
                    onClick={() => setActiveId(f.id)}
                    className="flex min-w-0 items-center gap-1.5"
                    title={f.name}
                  >
                    {isHiddenFile(f.name) && <EyeOff size={11} className="text-amber/80" />}
                    <span className="max-w-[140px] truncate font-mono text-[11px]">{getBaseName(f.name)}</span>
                  </button>
                  <button
                    onClick={() => deleteFile(f.id)}
                    title="Chiudi file"
                    className="rounded p-0.5 text-mute opacity-0 transition hover:bg-hover hover:text-rose group-hover:opacity-100"
                  >
                    <X size={11} />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            onClick={addBlank}
            title="Nuovo file vuoto"
            className="flex h-10 w-10 shrink-0 items-center justify-center border-l border-line text-mute transition hover:bg-elev hover:text-amber"
          >
            <FilePlus2 size={15} />
          </button>
        </div>

        {active && (
          <>
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-panel px-3 py-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="font-mono text-xs text-amber">$</span>
                <input
                  value={active.name}
                  onChange={(e) => updateActive({ name: e.target.value })}
                  aria-label="Nome del file e percorso"
                  spellCheck={false}
                  placeholder="nome-file.estensione"
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs font-medium text-white outline-none placeholder:text-mute"
                />
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {isHiddenFile(active.name) && (
                  <span className="rounded border border-amber/30 bg-amber/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber">
                    nascosto
                  </span>
                )}
                {isSmartphoneTricky(active.name) && (
                  <span className="hidden rounded border border-violet/30 bg-violet/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-violet sm:inline">
                    non creabile su smartphone
                  </span>
                )}
                <span className="font-mono text-[10px] text-mute">
                  {formatBytes(bytes)} · {lines} {lines === 1 ? 'riga' : 'righe'}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-[#0e121a] px-3 py-1.5">
              <div className="flex items-center gap-1 rounded-md border border-line bg-ink p-0.5">
                {([
                  ['edit', Code2, 'Editor'],
                  ['preview', Eye, 'Anteprima'],
                  ['split', Columns2, 'Dividi'],
                ] as const).map(([mode, Icon, label]) => (
                  <button
                    key={mode}
                    onClick={() => setEditorMode(mode)}
                    title={label}
                    className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
                      editorMode === mode ? 'bg-elev text-amber' : 'text-mute hover:text-soft'
                    }`}
                  >
                    <Icon size={12} />
                    <span className={mode === 'split' ? 'hidden xl:inline' : 'hidden sm:inline'}>{label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <div className="relative">
                  <button
                    onClick={() => setSnippetOpen((v) => !v)}
                    className="flex items-center gap-1 rounded-md border border-line bg-elev px-2 py-1 text-[11px] text-soft transition hover:border-amber/40 hover:text-amber"
                  >
                    <Wand2 size={12} /> <span className="hidden sm:inline">Snippet</span>
                  </button>
                  {snippetOpen && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setSnippetOpen(false)} />
                      <div className="animate-pop absolute right-0 top-8 z-30 w-48 rounded-lg border border-line bg-elev p-1 shadow-2xl">
                        {SNIPPETS.map((s) => (
                          <button
                            key={s.label}
                            onClick={() => insertSnippet(typeof s.text === 'function' ? s.text() : s.text)}
                            className="block w-full rounded px-2.5 py-2 text-left text-[11px] text-soft transition hover:bg-hover hover:text-amber"
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {active.preview === 'json' && (
                  <button
                    onClick={handleFormatJson}
                    title="Formatta JSON"
                    className="rounded-md border border-line bg-elev p-1.5 text-soft transition hover:border-mint/40 hover:text-mint"
                  >
                    <Code2 size={13} />
                  </button>
                )}
                <button
                  onClick={handleCopy}
                  title="Copia contenuto"
                  className="rounded-md border border-line bg-elev p-1.5 text-soft transition hover:border-mint/40 hover:text-mint"
                >
                  <Copy size={13} />
                </button>
                <button
                  onClick={handleDownloadActive}
                  title="Scarica file (Ctrl/Cmd+S)"
                  className="flex items-center gap-1 rounded-md border border-amber/40 bg-amber/10 px-2 py-1 text-[11px] font-medium text-amber transition hover:bg-amber/20"
                >
                  <Download size={12} /> <span className="hidden md:inline">.{getExtension(active.name) || 'file'}</span>
                </button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1">
              {editorMode !== 'preview' && (
                <div className={`min-h-0 min-w-0 flex-1 ${editorMode === 'split' ? 'border-r border-line' : ''}`}>
                  <CodeEditor
                    value={active.content}
                    onChange={(content) => updateActive({ content })}
                    onSave={handleDownloadActive}
                    textareaRef={textareaRef}
                  />
                </div>
              )}
              {editorMode !== 'edit' && (
                <div className={`min-h-0 min-w-0 ${editorMode === 'split' ? 'hidden lg:block lg:w-[46%] xl:w-[44%]' : 'flex-1'}`}>
                  <Preview file={active} onFormatJson={handleFormatJson} />
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <aside className="flex min-w-[240px] shrink-0 border-l border-line lg:flex">
        <ProjectPanel
          files={files}
          activeId={active?.id ?? ''}
          exporting={exporting}
          options={options}
          onOptionsChange={setOptions}
          onOpen={(id) => { setActiveId(id); }}
          onDelete={deleteFile}
          onDownloadOne={(f) => { downloadFile(f, options); showToast(`Scaricato ${getBaseName(f.name)}`); }}
          onDownloadZip={handleDownloadZip}
          onAddBlank={addBlank}
        />
      </aside>
    </>
  );

  /* ──────────────────────────────────────────────────────────────
     MOBILE: una vista alla volta + bottom nav
     ────────────────────────────────────────────────────────────── */
  const mobileHeader = (
    <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-panel px-3">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber to-[#e08e2d] shadow-lg shadow-amber/15">
          <Sparkles size={13} className="text-ink" strokeWidth={2.4} />
        </div>
        <h1 className="text-sm font-bold tracking-tight text-white">FileForge</h1>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {active && (
          <button
            onClick={handleDownloadActive}
            disabled={!active}
            className="flex items-center gap-1.5 rounded-lg bg-amber px-2.5 py-1.5 text-xs font-bold text-ink transition hover:bg-[#ffc85c] disabled:opacity-40"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Scarica</span>
          </button>
        )}
        <button
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-elev text-soft transition hover:border-amber/50 hover:text-amber"
          title="Altro"
        >
          <MoreVertical size={16} />
        </button>
      </div>
    </header>
  );

  const mobileBottomNav = (
    <nav className="flex shrink-0 border-t border-line bg-panel px-2 py-2">
      <div className="grid w-full grid-cols-3 gap-1 rounded-lg bg-ink p-1">
        {([
          ['templates', LayoutGrid, 'Modelli'],
          ['editor', Code2, 'Editor'],
          ['project', FolderArchive, `Progetto (${files.length})`],
        ] as const).map(([key, Icon, label]) => (
          <button
            key={key}
            onClick={() => setMobileView(key)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-md py-2 text-[10px] font-semibold transition ${
              mobileView === key ? 'bg-elev text-amber shadow-sm' : 'text-mute'
            }`}
          >
            <Icon size={16} />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );

  /* ── Mobile: Templates view ── */
  const templatesView = (
    <div className="flex h-full min-h-0 flex-col bg-panel">
      <div className="shrink-0 border-b border-line p-3">
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input
            className="w-full rounded-lg border border-line bg-ink py-2.5 pl-9 pr-8 text-xs text-white outline-none transition placeholder:text-mute focus:border-amber/60"
            placeholder="Cerca .env, .sh, json..."
          />
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {['Tutti', 'Dotfile', 'Script', 'Config', 'Web', 'Dati', 'Sistema', 'Documenti'].map((c) => (
            <button
              key={c}
              className="shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition border-line bg-elev text-mute hover:border-line hover:text-soft"
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <form className="shrink-0 border-b border-line bg-[#0f131c] p-3" onSubmit={(e) => {
        e.preventDefault();
        const input = e.currentTarget.elements.namedItem('name') as HTMLInputElement | null;
        if (input) createCustom(input.value);
      }}>
        <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-mute">
          <Sparkles size={12} className="text-amber" /> Nome / estensione libera
        </label>
        <input
          name="name"
          placeholder="es. .miofile, config.toml, script.rb"
          className="w-full rounded-lg border border-line bg-ink px-3 py-2 font-mono text-xs text-white outline-none placeholder:text-[#5a6580] focus:border-amber/60"
        />
        <div className="mt-2 flex flex-wrap gap-1">
          {['.gitignore', 'Dockerfile', 'config.toml', 'app.swift', 'backup.command'].map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => createCustom(hint)}
              className="rounded border border-line-soft bg-elev px-1.5 py-0.5 font-mono text-[10px] text-mute transition hover:border-amber/40 hover:text-amber"
            >
              {hint}
            </button>
          ))}
        </div>
      </form>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <div className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-[#5f6a82]">
          Modelli disponibili · {TEMPLATES.length}
        </div>
        <div className="space-y-1">
          {TEMPLATES.map((t) => {
            const activeTpl = t.id === active?.templateId;
            return (
              <button
                key={t.id}
                onClick={() => openTemplate(t)}
                className={`group flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition ${
                  activeTpl ? 'border-amber/45 bg-amber/[0.08]' : 'border-transparent hover:border-line hover:bg-elev'
                }`}
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-amber/25 bg-amber/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber">
                  {t.badge}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-[12px] font-semibold text-[#e6ebf5]">{t.name}</span>
                  <span className="mt-0.5 block line-clamp-2 text-[11px] leading-snug text-mute">{t.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  /* ── Mobile: Editor view ── */
  const editorView = (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* File tabs */}
      <div className="flex h-10 shrink-0 items-center border-b border-line bg-[#0e121a] px-2 overflow-x-auto">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {files.map((f) => {
            const isActive = f.id === active?.id;
            return (
              <button
                key={f.id}
                onClick={() => setActiveId(f.id)}
                className={isActive
                  ? 'shrink-0 flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition border-amber/50 bg-amber/[0.10] text-amber'
                  : 'shrink-0 flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition border-transparent text-mute hover:bg-elev hover:text-soft'
                } title={f.name}>
                {isHiddenFile(f.name) && <EyeOff size={10} className="text-amber/80" />}
                <span className="max-w-[120px] truncate font-mono">{getBaseName(f.name)}</span>
                <button
                  onClick={(ev) => { ev.stopPropagation(); deleteFile(f.id); }}
                  className="ml-1 shrink-0 rounded p-0.5 text-mute opacity-60 transition hover:text-rose hover:opacity-100"
                  title="Rimuovi"
                >
                  <X size={10} />
                </button>
              </button>
            );
          })}
          <button
            onClick={addBlank}
            className="shrink-0 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-elev text-soft transition hover:bg-hover hover:text-amber"
            title="Nuovo file vuoto"
          >
            <FilePlus2 size={13} />
          </button>
        </div>
      </div>

      {active && (
        <>
          {/* Filename bar */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-panel px-3 py-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="font-mono text-xs text-amber">$</span>
              <input
                value={active.name}
                onChange={(e) => updateActive({ name: e.target.value })}
                aria-label="Nome del file e percorso"
                spellCheck={false}
                placeholder="nome-file.estensione"
                className="min-w-0 flex-1 bg-transparent font-mono text-xs font-medium text-white outline-none placeholder:text-mute"
              />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="font-mono text-[10px] text-mute">
                {formatBytes(bytes)} · {lines} {lines === 1 ? 'riga' : 'righe'}
              </span>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-[#0e121a] px-3 py-1.5">
            <div className="flex items-center gap-1 rounded-md border border-line bg-ink p-0.5">
              {([
                ['edit', Code2, 'Scrivi'],
                ['preview', Eye, 'Anteprima'],
              ] as const).map(([mode, Icon, label]) => (
                <button
                  key={mode}
                  onClick={() => setEditorMode(mode === 'preview' ? 'preview' : 'edit')}
                  title={label}
                  className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
                    (mode === 'edit' ? editorMode === 'edit' : editorMode === 'preview')
                      ? 'bg-elev text-amber'
                      : 'text-mute hover:text-soft'
                  }`}
                >
                  <Icon size={12} />
                  <span className="block">{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 flex-1 justify-end">
              <div className="relative">
                <button
                  onClick={() => setSnippetOpen((v) => !v)}
                  className="flex items-center gap-1 rounded-md border border-line bg-elev px-2 py-1 text-[11px] text-soft transition hover:border-amber/40 hover:text-amber"
                >
                  <Wand2 size={12} /> Snippet
                </button>
                {snippetOpen && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setSnippetOpen(false)} />
                    <div className="animate-pop absolute bottom-[56px] right-2 z-30 w-48 rounded-lg border border-line bg-elev p-1 shadow-2xl">
                      {SNIPPETS.map((s) => (
                        <button
                          key={s.label}
                          onClick={() => insertSnippet(typeof s.text === 'function' ? s.text() : s.text)}
                          className="block w-full rounded px-2.5 py-2 text-left text-[11px] text-soft transition hover:bg-hover hover:text-amber"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {active.preview === 'json' && (
                <button
                  onClick={handleFormatJson}
                  title="Formatta JSON"
                  className="rounded-md border border-line bg-elev p-1.5 text-soft transition hover:border-mint/40 hover:text-mint"
                >
                  <Code2 size={13} />
                </button>
              )}
              <button
                onClick={handleCopy}
                title="Copia contenuto"
                className="rounded-md border border-line bg-elev p-1.5 text-soft transition hover:border-mint/40 hover:text-mint"
              >
                <Copy size={13} />
              </button>
              <button
                onClick={handleDownloadActive}
                title="Scarica file"
                className="flex items-center gap-1 rounded-md border border-amber/40 bg-amber/10 px-2 py-1 text-[11px] font-medium text-amber transition hover:bg-amber/20"
              >
                <Download size={12} /> <span className="hidden sm:inline">.{getExtension(active.name) || 'file'}</span>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex min-h-0 flex-1">
            {editorMode !== 'preview' && (
              <div className="min-h-0 min-w-0 flex-1">
                <CodeEditor
                  value={active.content}
                  onChange={(content) => updateActive({ content })}
                  onSave={handleDownloadActive}
                  textareaRef={textareaRef}
                />
              </div>
            )}
            {editorMode !== 'edit' && (
              <div className="min-h-0 min-w-0 flex-1">
                <Preview file={active} onFormatJson={handleFormatJson} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );

  /* ── Mobile: Project view ── */
  const projectView = (
    <div className="flex h-full min-h-0 flex-col bg-panel">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-3 py-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-soft">File nel progetto</h2>
          <p className="mt-0.5 text-[10px] text-mute">{files.length} {files.length === 1 ? 'file pronto' : 'file pronti'} · salvati nel browser</p>
        </div>
        <button
          onClick={addBlank}
          title="Aggiungi file vuoto"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-elev text-soft transition hover:border-amber/50 hover:text-amber"
        >
          <FilePlus2 size={14} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 space-y-1">
        {files.length === 0 && (
          <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-mute">
            Nessun file. Scegli un modello o creane uno personalizzato.
          </div>
        )}
        {files.map((f) => {
          const activeF = f.id === activeId;
          const fileBytes = new TextEncoder().encode(f.content).length;
          return (
            <div
              key={f.id}
              className={`group flex items-center gap-2 rounded-lg border px-2 py-2 transition ${
                activeF ? 'border-amber/40 bg-amber/[0.07]' : 'border-transparent hover:border-line hover:bg-elev'
              }`}
            >
              <button
                onClick={() => { setActiveId(f.id); setMobileView('editor'); }}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                {isHiddenFile(f.name) ? (
                  <EyeOff size={14} className="shrink-0 text-amber" />
                ) : (
                  <FileCode2 size={14} className="shrink-0 text-mint" />
                )}
                <span className="min-w-0">
                  <span className="block truncate font-mono text-[11px] font-medium text-[#e6ebf5]" title={f.name}>
                    {getBaseName(f.name)}
                  </span>
                  <span className="block truncate font-mono text-[10px] text-mute">
                    {getExtension(f.name) ? `.${getExtension(f.name)}` : 'senza est.'} · {formatBytes(fileBytes)}
                  </span>
                </span>
              </button>
              <button
                onClick={() => { downloadFile(f, options); showToast(`Scaricato ${getBaseName(f.name)}`); }}
                title="Scarica questo file"
                className="shrink-0 rounded p-1 text-mute opacity-70 transition hover:bg-hover hover:text-mint hover:opacity-100"
              >
                <Download size={13} />
              </button>
              <button
                onClick={() => deleteFile(f.id)}
                title="Rimuovi dal progetto"
                className="shrink-0 rounded p-1 text-mute opacity-60 transition hover:bg-rose/10 hover:text-rose hover:opacity-100"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="shrink-0 space-y-3 border-t border-line bg-[#0f131c] p-3">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-mute">Opzioni di esportazione</div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-soft">
            <span>Fine riga</span>
            <span className="text-[10px] text-mute">CRLF per .bat/.cmd</span>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-ink p-1">
            {(['LF', 'CRLF'] as const).map((eol) => (
              <button
                key={eol}
                onClick={() => setOptions({ ...options, lineEnding: eol })}
                className={`rounded-md py-1 font-mono text-[11px] font-medium transition ${
                  options.lineEnding === eol ? 'bg-amber text-ink' : 'text-mute hover:text-soft'
                }`}
              >
                {eol}
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <span className="text-[11px] text-soft">
            BOM UTF-8
            <span className="block text-[10px] text-mute">accenti corretti su Windows</span>
          </span>
          <input
            type="checkbox"
            checked={options.bom}
            onChange={(e) => setOptions({ ...options, bom: e.target.checked })}
            className="h-4 w-4 accent-[#f5b942]"
          />
        </label>
        <button
          onClick={handleDownloadZip}
          disabled={files.length === 0 || exporting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber py-2.5 text-xs font-bold text-ink transition hover:bg-[#ffc85c] disabled:opacity-40"
        >
          {exporting ? <span className="text-[10px] animate-pulse">Creazione ZIP...</span> : <span>Scarica tutto (.zip)</span>}
        </button>
        <p className="text-center text-[10px] leading-snug text-mute">
          Le cartelle nei nomi file vengono ricreate nello ZIP.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink text-[#e6ebf5]">
      {typeof window !== 'undefined' && window.innerWidth >= 1024
        ? desktopLayout
        : (
          <>
            {mobileHeader}
            <div className="flex min-h-0 flex-1 overflow-hidden">
              {mobileView === 'templates' && templatesView}
              {mobileView === 'editor' && editorView}
              {mobileView === 'project' && projectView}
            </div>
            {mobileBottomNav}
          </>
        )}
      {toast && (
        <div className="animate-toast pointer-events-none fixed bottom-[72px] left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-mint/30 bg-elev/95 px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur">
          <Check size={14} className="shrink-0 text-mint" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
