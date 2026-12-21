import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Code2, Eye, FileCode2, Info, Sparkles } from 'lucide-react';
import type { WorkspaceFile } from '../utils/fileUtils';
import {
  formatBytes, formatJson, getExtension, getMimeType, isHiddenFile, isSmartphoneTricky,
  parseDelimited, parseIcs, parseVcf, renderMarkdown,
} from '../utils/fileUtils';

interface PreviewProps {
  file: WorkspaceFile;
  onFormatJson: () => void;
}

function highlightJson(text: string): string {
  const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return escaped.replace(
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (match) => {
      let cls = 'text-violet';
      if (match.startsWith('"')) cls = /:\s*$/.test(match) ? 'text-mint' : 'text-amber';
      else if (/^(true|false|null)$/.test(match)) cls = 'text-rose';
      return `<span class="${cls}">${match}</span>`;
    },
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line-soft py-2 last:border-0">
      <span className="text-[11px] uppercase tracking-wider text-mute">{label}</span>
      <span className="truncate font-mono text-xs text-soft" title={value}>{value}</span>
    </div>
  );
}

export default function Preview({ file, onFormatJson }: PreviewProps) {
  const { content, name, preview } = file;
  // Qui il div renderizza HTML sanitizzato: eventi inline e script vengono rimossi.
  // Il Markdown non è pensato per contenuti eseguibili.
  const ext = getExtension(name);
  const bytes = new TextEncoder().encode(content).length;
  const lineCount = content ? content.split('\n').length : 0;

  const jsonResult = useMemo(() => (preview === 'json' ? formatJson(content) : null), [content, preview]);
  const csvRows = useMemo(() => {
    if (preview !== 'csv') return [];
    const firstLine = content.split(/\r?\n/)[0] ?? '';
    const sep = firstLine.split('\t').length > firstLine.split(';').length ? '\t'
      : firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
    return parseDelimited(content, sep);
  }, [content, preview]);
  const ics = useMemo(() => (preview === 'ics' ? parseIcs(content) : null), [content, preview]);
  const vcf = useMemo(() => (preview === 'vcf' ? parseVcf(content) : null), [content, preview]);
  const html = useMemo(() => (preview === 'markdown' ? renderMarkdown(content) : ''), [content, preview]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0d1119]">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-soft">
          <Eye size={14} className="text-mint" />
          Anteprima
          <span className="rounded bg-elev px-1.5 py-0.5 font-mono text-[10px] text-mute">
            {preview === 'text' ? 'metadati' : preview}
          </span>
        </div>
        {preview === 'json' && jsonResult?.ok && (
          <button
            onClick={onFormatJson}
            disabled={!jsonResult?.ok}
            title={jsonResult?.ok ? 'Formatta JSON' : 'JSON non valido'}
            className="flex items-center gap-1.5 rounded-md border border-line bg-elev px-2 py-1 text-[11px] text-soft transition hover:border-mint/50 hover:text-mint disabled:cursor-not-allowed disabled:opacity-30"
          >
            <Code2 size={12} /> Formatta JSON
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {preview === 'html' && (
          <iframe
            title="Anteprima HTML"
            sandbox="allow-scripts allow-modals allow-forms"
            srcDoc={content}
            className="h-full w-full border-0 bg-white"
          />
        )}

        {preview === 'svg' && (
          <iframe
            title="Anteprima SVG"
            sandbox=""
            srcDoc={`<!doctype html><html><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0d1119;padding:24px;box-sizing:border-box">${content}</body></html>`}
            className="h-full w-full border-0"
          />
        )}

        {preview === 'markdown' && (
          <div className="mx-auto max-w-2xl px-6 py-6">
            <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        )}

        {preview === 'json' && jsonResult && (
          <div className="p-4">
            {jsonResult.ok ? (
              <>
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-mint/25 bg-mint/10 px-3 py-2 text-xs text-mint">
                  <CheckCircle2 size={14} /> JSON valido · {Object.keys(JSON.parse(content) ?? {}).length > 0 ? 'struttura riconosciuta' : 'vuoto'}
                </div>
                <pre
                  className="overflow-x-auto rounded-lg border border-line bg-ink p-4 font-mono text-[12px] leading-6 text-soft"
                  dangerouslySetInnerHTML={{ __html: highlightJson(jsonResult.formatted) }}
                />
              </>
            ) : (
              <div className="rounded-lg border border-rose/30 bg-rose/10 p-4 text-xs text-rose">
                <div className="mb-1 flex items-center gap-2 font-semibold"><AlertTriangle size={14} /> JSON non valido</div>
                <p className="font-mono opacity-90">{jsonResult.error}</p>
              </div>
            )}
          </div>
        )}

        {preview === 'csv' && (
          <div className="p-4">
            {csvRows.length > 0 ? (
              <div className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead>
                    <tr className="bg-elev">
                      {csvRows[0].map((cell, i) => (
                        <th key={i} className="border-b border-line px-3 py-2 font-semibold text-amber">{cell}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRows.slice(1).map((row, r) => (
                      <tr key={r} className="even:bg-white/[0.02]">
                        {csvRows[0].map((_, c) => (
                          <td key={c} className="border-b border-line-soft px-3 py-2 text-soft">{row[c] ?? ''}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-mute">Nessuna riga da visualizzare.</p>
            )}
          </div>
        )}

        {(preview === 'ics' || preview === 'vcf') && (
          <div className="mx-auto max-w-lg p-5">
            <div className="rounded-xl border border-line bg-elev/60 p-5">
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-amber">
                <Sparkles size={15} />
                {preview === 'ics' ? 'Evento calendario (.ics)' : 'Scheda contatto (.vcf)'}
              </div>
              <h3 className="mb-4 text-lg font-bold text-white">{preview === 'ics' ? ics?.title : vcf?.title}</h3>
              <div className="space-y-1">
                {(preview === 'ics' ? ics?.rows : vcf?.rows)?.map(([label, val], i) => (
                  <MetaRow key={i} label={label} value={val} />
                ))}
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-ink/60 p-3 text-[11px] leading-relaxed text-mute">
                <Info size={13} className="mt-0.5 shrink-0 text-mint" />
                Scarica questo file e aprilo sullo smartphone: verrà importato automaticamente
                {preview === 'ics' ? ' nel Calendario di iOS/Android.' : ' nella Rubrica di iOS/Android.'}
              </p>
            </div>
          </div>
        )}

        {preview === 'xml' && (
          <div className="p-4">
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-mint/20 bg-mint/10 px-3 py-2 text-xs text-mint">
              <CheckCircle2 size={14} /> Documento XML · struttura leggibile
            </div>
            <pre className="overflow-x-auto rounded-lg border border-line bg-ink p-4 font-mono text-[12px] leading-6 text-[#c6d4ec]">
              {content}
            </pre>
          </div>
        )}

        {preview === 'text' && (
          <div className="mx-auto max-w-2xl space-y-4 p-5">
            {(isHiddenFile(name) || isSmartphoneTricky(name)) && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber/25 bg-amber/10 p-3 text-xs leading-relaxed text-amber">
                <Info size={14} className="mt-0.5 shrink-0" />
                <span>
                  {isHiddenFile(name)
                    ? 'Questo è un file nascosto (dotfile): quasi tutti i file manager di smartphone non consentono di crearlo.'
                    : `Il formato .${ext || '(senza estensione)'} non è creabile nativamente da iOS o Android. FileForge lo genera e lo esporta fedelmente.`}
                </span>
              </div>
            )}

            <div className="rounded-xl border border-line bg-elev/50 px-4 py-1">
              <MetaRow label="Nome file" value={name} />
              <MetaRow label="Estensione" value={ext ? `.${ext}` : 'nessuna'} />
              <MetaRow label="Tipo MIME" value={getMimeType(name)} />
              <MetaRow label="Dimensione" value={formatBytes(bytes)} />
              <MetaRow label="Righe" value={String(lineCount)} />
              <MetaRow label="Caratteri" value={String(content.length)} />
              <MetaRow label="Codifica" value="UTF-8" />
            </div>

            <div className="rounded-xl border border-line bg-ink">
              <div className="flex items-center gap-2 border-b border-line-soft px-4 py-2 text-[11px] uppercase tracking-wider text-mute">
                <FileCode2 size={13} /> Prime righe
              </div>
              <pre className="max-h-72 overflow-auto px-4 py-3 font-mono text-[11px] leading-5 text-soft">
                {content ? content.split('\n').slice(0, 24).join('\n') || '(file vuoto)' : '(file vuoto)'}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
