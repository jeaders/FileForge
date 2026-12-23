import {
  Download, EyeOff, FileCode2, FilePlus2, FolderArchive, Loader2, Trash2,
} from 'lucide-react';
import type { ExportOptions, WorkspaceFile } from '../utils/fileUtils';
import { formatBytes, getBaseName, getExtension, isHiddenFile } from '../utils/fileUtils';

interface ProjectPanelProps {
  files: WorkspaceFile[];
  activeId: string;
  exporting: boolean;
  options: ExportOptions;
  onOptionsChange: (o: ExportOptions) => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onDownloadOne: (file: WorkspaceFile) => void;
  onDownloadZip: () => void;
  onAddBlank: () => void;
}

export default function ProjectPanel({
  files, activeId, exporting, options, onOptionsChange,
  onOpen, onDelete, onDownloadOne, onDownloadZip, onAddBlank,
}: ProjectPanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-panel">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-3 py-3">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-soft">File nel progetto</h2>
          <p className="mt-0.5 text-[10px] text-mute">{files.length} {files.length === 1 ? 'file pronto' : 'file pronti'} · salvati nel browser</p>
        </div>
        <button
          onClick={onAddBlank}
          title="Aggiungi file vuoto"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-elev text-soft transition hover:border-amber/50 hover:text-amber"
        >
          <FilePlus2 size={14} />
        </button>
      </div>

      {/* File list */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {files.length === 0 && (
          <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-mute">
            Nessun file. Scegli un modello o creane uno personalizzato.
          </div>
        )}
        <div className="space-y-1">
          {files.map((f) => {
            const active = f.id === activeId;
            const bytes = new TextEncoder().encode(f.content).length;
            return (
              <div
                key={f.id}
                className={`group flex items-center gap-2 rounded-lg border px-2 py-2 transition ${
                  active ? 'border-amber/40 bg-amber/[0.07]' : 'border-transparent hover:border-line hover:bg-elev'
                }`}
              >
                <button onClick={() => onOpen(f.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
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
                      {f.name.includes('/') ? `${f.name.split('/').slice(0, -1).join('/')}/ · ` : ''}
                      {getExtension(f.name) ? `.${getExtension(f.name)}` : 'senza est.'} · {formatBytes(bytes)}
                    </span>
                  </span>
                </button>
                <button
                  onClick={() => onDownloadOne(f)}
                  title="Scarica questo file"
                  className="shrink-0 rounded p-1.5 text-mute opacity-80 transition hover:bg-hover hover:text-mint hover:opacity-100 active:bg-hover"
                >
                  <Download size={14} />
                </button>
                <button
                  onClick={() => onDelete(f.id)}
                  title="Rimuovi dal progetto"
                  className="shrink-0 rounded p-1.5 text-mute opacity-70 transition hover:bg-rose/10 hover:text-rose hover:opacity-100 active:bg-rose/20"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Export settings */}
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
                onClick={() => onOptionsChange({ ...options, lineEnding: eol })}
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
            onChange={(e) => onOptionsChange({ ...options, bom: e.target.checked })}
            className="h-4 w-4 accent-[#f5b942]"
          />
        </label>

        <button
          onClick={onDownloadZip}
          disabled={files.length === 0 || exporting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber py-2.5 text-xs font-bold text-ink transition hover:bg-[#ffc85c] disabled:opacity-40"
        >
          {exporting ? <Loader2 size={15} className="animate-spin" /> : <FolderArchive size={15} />}
          {exporting ? 'Creazione ZIP...' : 'Scarica tutto (.zip)'}
        </button>
        <p className="text-center text-[10px] leading-snug text-mute">
          Le cartelle nei nomi file (es. <span className="font-mono text-soft">.github/workflows/ci.yml</span>) vengono ricreate nello ZIP.
        </p>
      </div>
    </div>
  );
}
