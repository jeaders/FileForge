import { useCallback, useEffect, useRef, useState } from 'react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export default function CodeEditor({ value, onChange, onSave, textareaRef }: CodeEditorProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const ref = textareaRef ?? internalRef;
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [activeLine, setActiveLine] = useState(1);

  const lines = value.split('\n');
  const lineNumbers = lines.map((_, i) => i + 1);

  const syncGutter = useCallback(() => {
    const ta = ref.current;
    if (ta && gutterRef.current) gutterRef.current.scrollTop = ta.scrollTop;
    if (ta) setActiveLine(value.slice(0, ta.selectionStart).split('\n').length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, value]);

  useEffect(() => { syncGutter(); }, [value, syncGutter]);

  const insertAtSelection = (text: string, selectOffset?: number) => {
    const ta = ref.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + (selectOffset ?? text.length);
      ta.setSelectionRange(pos, pos);
      syncGutter();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onSave();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const multiLine = start !== end && value.slice(lineStart, end).includes('\n');

      if (multiLine) {
        const block = value.slice(lineStart, end);
        const transformed = e.shiftKey
          ? block.replace(/^ {1,2}/gm, '')
          : block.replace(/^/gm, '  ');
        const next = value.slice(0, lineStart) + transformed + value.slice(end);
        onChange(next);
        requestAnimationFrame(() => {
          ta.setSelectionRange(lineStart, lineStart + transformed.length);
          syncGutter();
        });
        return;
      }

      if (e.shiftKey) {
        const before = value.slice(lineStart, start);
        const removed = before.match(/^ {1,2}/)?.[0].length ?? (before.startsWith('\t') ? 1 : 0);
        if (removed > 0) {
          const next = value.slice(0, lineStart) + value.slice(lineStart + removed);
          onChange(next);
          requestAnimationFrame(() => {
            ta.setSelectionRange(Math.max(lineStart, start - removed), Math.max(lineStart, end - removed));
          });
        }
        return;
      }
      insertAtSelection('  ');
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indent = currentLine.match(/^[ \t]*/)?.[0] ?? '';
      const extra = /[{[(:]\s*$/.test(currentLine) ? '  ' : '';
      const next = value.slice(0, start) + `\n${indent}${extra}` + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        // Il cursore va spostato dopo il nuovo contenuto: la onChange è async
        // e il textarea può ancora mostrare il vecchio valore.
        ta.setSelectionRange(start + `\n${indent}${extra}`.length, start + `\n${indent}${extra}`.length);
        syncGutter();
      });
      return;
    }

    // Auto-chiusura di parentesi e virgolette quando non c'è selezione
    if (start === end && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
      const close = pairs[e.key];
      if (close) {
        const after = value[start];
        if (e.key === '"' || e.key === "'" || e.key === '`') {
          if (after === e.key) {
            e.preventDefault();
            ta.setSelectionRange(start + 1, start + 1);
            return;
          }
          const prevChar = value[start - 1];
          if (prevChar && /[\w]/.test(prevChar)) return;
        } else if (after && !/[\s)\]}]/.test(after)) {
          // non auto-chiudere se c'è già un carattere subito dopo
          return;
        }
        e.preventDefault();
        insertAtSelection(e.key + close, 1);
      }
    }
  };

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-ink font-mono text-[13px] leading-[22px]">
      {/* Gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="w-12 shrink-0 select-none overflow-hidden border-r border-line-soft bg-[#0d1119] py-4 text-right text-[11px] text-[#4d5870]"
      >
        {lineNumbers.map((n) => (
          <div
            key={n}
            className={`h-[22px] pr-3 transition-colors ${n === activeLine ? 'font-semibold text-amber' : ''}`}
          >
            {n}
          </div>
        ))}
      </div>

      {/* Textarea */}
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onKeyUp={syncGutter}
        onClick={syncGutter}
        onScroll={syncGutter}
        onSelect={syncGutter}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        placeholder="Inizia a scrivere il tuo file..."
        className="code-input h-full w-full flex-1 resize-none bg-transparent px-4 py-4 text-[#dce4f2] outline-none placeholder:text-[#4d5870]"
      />
    </div>
  );
}
