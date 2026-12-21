import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, Code2, Columns2, Copy, Download, Eye, EyeOff, FilePlus2, FolderArchive,
  LayoutGrid, Sparkles, Wand2, X,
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

  // Persistenza difensiva: non scrivere se il nuovo stato supera la quota stimata.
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

  // Persistenza automatica (salta i refresh inutili dopo un fallimento di quota)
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

  // Cmd/Ctrl+S globale (quando il focus non è nell'editor)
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
        // Dopo l'update React il textarea è comunque lo stesso nodo: il cursore
        // va riposizionato dopo l'inserto, altrimenti torna alla posizione vecchia.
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

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink text-[#e6ebf5]">
      {/* ── TOP BAR ─────────────────────────────────────────────────────── */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-panel px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber to-[#e08e2d] shadow-lg shadow-amber/15">
            <Sparkles size={17} className="text-ink" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">FileForge</h1>
              <span className="hidden rounded border border-line bg-elev px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-mute sm:inline">
                file studio
              </span>
            </div>
            <p className="hidden truncate text-[10px] text-mute sm:block">
              Crea qualsiasi file dal tuo smartphone · .txt, .env, .sh, .gitignore e molto altro
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-mint/20 bg-mint/[0.07] px-2.5 py-1 text-[10px] font-medium text-mint lg:flex">
            <Check size={11} /> Salvataggio automatico
          </span>
          <button
            onClick={handleDownloadActive}
            disabled={!active}
            className="flex items-center gap-1.5 rounded-lg bg-amber px-3 py-2 text-xs font-bold text-ink transition hover:bg-[#ffc85c] disabled:opacity-40"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Scarica file</span>
          </button>
        </div>
      </header>

      {/* ── MOBILE VIEW SWITCHER ────────────────────────────────────────── */}
      <nav className="flex shrink-0 border-b border-line bg-panel px-2 py-1.5 lg:hidden">
        <div className="grid w-full grid-cols-3 gap-1 rounded-lg bg-ink p-1">
          {([
            ['templates', LayoutGrid, 'Modelli'],
            ['editor', Code2, 'Editor'],
            ['project', FolderArchive, `Progetto (${files.length})`],
          ] as const).map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setMobileView(key)}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-semibold transition ${
                mobileView === key ? 'bg-elev text-amber shadow-sm' : 'text-mute'
              }`}
            >
              <Icon size={14} /> <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* ── MAIN WORKSPACE ──────────────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1">
        {/* Left: templates */}
        <aside className={`${mobileView === 'templates' ? 'flex' : 'hidden'} w-full shrink-0 border-r border-line lg:flex lg:w-[288px] xl:w-[310px]`}>
          <TemplateSidebar
            onCreateFromTemplate={openTemplate}
            onCreateCustom={createCustom}
            activeTemplateId={active?.templateId}
          />
        </aside>

        {/* Center: editor */}
        <main className={`${mobileView === 'editor' ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col lg:flex`}>
          {/* Tabs */}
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
                      className="rounded p-0.5 text-mute opacity-0 transition hover:bg-hover hover:text-rose group-hover:opacity-100 max-sm:opacity-60"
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

              {/* Toolbar */}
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
                  {/* Snippet menu */}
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

              {/* Content area */}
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

        {/* Right: project panel */}
        <aside className={`${mobileView === 'project' ? 'flex' : 'hidden'} w-full shrink-0 border-l border-line lg:flex lg:w-[260px] xl:w-[280px]`}>
          <ProjectPanel
            files={files}
            activeId={active?.id ?? ''}
            exporting={exporting}
            options={options}
            onOptionsChange={setOptions}
            onOpen={(id) => { setActiveId(id); setMobileView('editor'); }}
            onDelete={deleteFile}
            onDownloadOne={(f) => { downloadFile(f, options); showToast(`Scaricato ${getBaseName(f.name)}`); }}
            onDownloadZip={handleDownloadZip}
            onAddBlank={addBlank}
          />
        </aside>
      </div>

      {/* ── TOAST ───────────────────────────────────────────────────────── */}
      {toast && (
        <div className="animate-toast pointer-events-none fixed bottom-5 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-mint/30 bg-elev/95 px-4 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur">
          <Check size={14} className="shrink-0 text-mint" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
