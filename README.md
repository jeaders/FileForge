# FileForge

Crea, modifica ed esporta file di qualsiasi tipo dal browser: `.txt`, `.env`, `.gitignore`, `.sh`, `.bat`, `.ps1`, `.py`, `.json`, `.csv`, `.ics`, `.vcf`, HTML, SVG, Markdown e centinaia di altre estensioni.

## Avvio

```bash
npm install
npm run dev        # http://localhost:5173
```

## Build e verifica

```bash
npm run typecheck  # TypeScript in strict mode
npm run test       # 12 test su parser, export, Markdown/XSS
npm run build      # produce dist/index.html (bundle unico, ~140 kB gzip)
npm run preview    # serve il build in locale su http://localhost:4173
```

Il bundle è un singolo `dist/index.html` (vite-plugin-singlefile): basta caricarlo
su qualsiasi host statico, incluso Netlify senza configurazione.

## Netlify

- Build command: `npm run build`
- Publish directory: `dist`
- Nessuna variabile d'ambiente necessaria (l'app è client-only e non salva nulla su un server).

Lavori aggiunti in un secondo momento: netlify.toml con redirect SPA (utile se si
aggiungono rotte) e comandi/versioni dei pacchetti.

## Privacy

Tutto il lavoro avviene nel browser: i file sono salvati in `localStorage` con un
limite difensivo di ~2 MB e possono essere esportati in ZIP.
