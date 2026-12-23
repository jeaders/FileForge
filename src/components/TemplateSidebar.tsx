import { useMemo, useState } from 'react';
import {
  Cpu, Database, EyeOff, FilePlus2, FileText, Globe, Search, Settings2, Sparkles, Terminal, X,
} from 'lucide-react';
import { CATEGORIES, TEMPLATES, type Category, type FileTemplate } from '../data/templates';

const CATEGORY_ICON = {
  Dotfile: EyeOff,
  Script: Terminal,
  Config: Settings2,
  Web: Globe,
  Dati: Database,
  Sistema: Cpu,
  Documenti: FileText,
};

const CATEGORY_COLOR: Record<Exclude<Category, 'Tutti'>, string> = {
  Dotfile: 'text-amber bg-amber/10 border-amber/25',
  Script: 'text-violet bg-violet/10 border-violet/25',
  Config: 'text-mint bg-mint/10 border-mint/25',
  Web: 'text-sky-400 bg-sky-400/10 border-sky-400/25',
  Dati: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/25',
  Sistema: 'text-rose bg-rose/10 border-rose/25',
  Documenti: 'text-soft bg-white/5 border-line',
};

interface TemplateSidebarProps {
  onCreateFromTemplate: (t: FileTemplate) => void;
  onCreateCustom: (filename: string) => void;
  activeTemplateId?: string;
}

export default function TemplateSidebar({ onCreateFromTemplate, onCreateCustom, activeTemplateId }: TemplateSidebarProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>('Tutti');
  const [customName, setCustomName] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATES.filter((t) => {
      const matchCat = category === 'Tutti' || t.category === category;
      const matchQuery = !q || `${t.name} ${t.filename} ${t.description} ${t.category} ${t.badge ?? ''}`.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, category]);

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customName.trim().replace(/^\/+/, '');
    if (!cleaned) return;
    onCreateCustom(cleaned);
    setCustomName('');
  };

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-col bg-panel">
      {/* Search */}
      <div className="shrink-0 border-b border-line p-3">
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca .env, .sh, json..."
            className="w-full rounded-lg border border-line bg-ink py-2.5 pl-9 pr-8 text-xs text-white outline-none transition placeholder:text-mute focus:border-amber/60"
          />
          {query && (
            <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-white">
              <X size={13} />
            </button>
          )}
        </div>

        {/* Categories */}
        <div className="mt-3 w-full flex gap-1.5 overflow-x-auto [-webkit-overflow-scrolling:touch] pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-md border min-h-[44px] min-w-[44px] px-3 py-2 text-[11px] font-medium transition ${
                category === c
                  ? 'border-amber/50 bg-amber/15 text-amber'
                  : 'border-line bg-elev text-mute hover:border-line hover:text-soft active:bg-elev/80'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Custom creator */}
      <form onSubmit={submitCustom} className="shrink-0 border-b border-line bg-[#0f131c] p-3">
        <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-mute">
          <Sparkles size={12} className="text-amber" /> Nome / estensione libera
        </label>
        <div className="flex gap-1.5">
          <input
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="es. .miofile, config.toml, script.rb"
            className="min-w-0 flex-1 rounded-lg border border-line bg-ink px-3 py-2 font-mono text-xs text-white outline-none placeholder:text-[#5a6580] focus:border-amber/60"
          />
          <button
            type="submit"
            disabled={!customName.trim()}
            title="Crea file personalizzato"
            className="flex shrink-0 items-center gap-1 rounded-lg bg-amber px-3 py-2 text-xs font-bold text-ink transition hover:bg-[#ffc85c] disabled:opacity-40"
          >
            <FilePlus2 size={14} />
            <span className="hidden sm:inline">Crea</span>
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {['.gitignore', 'Dockerfile', 'config.toml', 'app.swift', 'backup.command'].map((hint) => (
            <button
              key={hint}
              type="button"
              onClick={() => onCreateCustom(hint)}
              className="rounded border border-line-soft bg-elev px-1.5 py-0.5 font-mono text-[10px] text-mute transition hover:border-amber/40 hover:text-amber"
            >
              {hint}
            </button>
          ))}
        </div>
      </form>

      {/* Template list */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <div className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-[#5f6a82]">
          Modelli disponibili · {filtered.length}
        </div>
        <div className="space-y-1">
          {filtered.map((t) => {
            const Icon = CATEGORY_ICON[t.category];
            const active = activeTemplateId === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onCreateFromTemplate(t)}
                className={`group flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition ${
                  active
                    ? 'border-amber/45 bg-amber/[0.08]'
                    : 'border-transparent hover:border-line hover:bg-elev'
                }`}
              >
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${CATEGORY_COLOR[t.category]}`}>
                  <Icon size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-mono text-[12px] font-semibold text-[#e6ebf5]">{t.name}</span>
                    {t.badge && (
                      <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-medium text-mute">
                        {t.badge}
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block line-clamp-2 text-[11px] leading-snug text-mute">{t.description}</span>
                </span>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-mute">
              Nessun modello trovato.<br />Usa il campo qui sopra per creare un nome personalizzato!
            </div>
          )}
        </div>
      </div>

      {/* Footer hint */}
      <div className="shrink-0 border-t border-line p-3 text-[11px] leading-relaxed text-mute">
        <span className="font-semibold text-soft">Perché FileForge?</span> iOS e Android bloccano
        dotfile, script ed estensioni arbitrarie. Qui puoi scriverli, anteprimarli ed esportarli.
      </div>
    </div>
  );
}
