# FileForge

<p align="center">
  <img src="docs/banner.svg" alt="FileForge banner" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshot.svg" alt="FileForge interfaccia" width="100%" max-width="960px" style="border-radius:16px; border:1px solid #252d3d; background:#0b0e14;" />
  <br/>
  <em>Interfaccia: editor centrale, anteprima live a destra e pannello modelli a sinistra.</em>
</p>

**FileForge** è uno studio di file che gira interamente nel browser. Ti permette di creare, modificare, visualizzare in anteprima ed esportare file di qualsiasi tipo — `.txt`, `.env`, `.gitignore`, `.sh`, `.bat`, `.ps1`, `.py`, `.json`, `.csv`, `.ics`, `.vcf`, HTML, SVG, Markdown, RTF, YAML, INI e centinaia di altre estensioni — senza installare nulla e senza inviare dati a un server.

Ideale da smartphone, tablet o desktop quando ti serve un file al volo e non hai un editor a portata di mano.

## 🔗 Versione online

Puoi usare FileForge immediatamente senza installare nulla:

https://allfileforge.netlify.app

L'app è client-only: tutto il lavoro resta nel tuo browser (`localStorage`), nulla viene salvato o trasmesso a un server remoto.

## 📦 Cosa fa FileForge

| Funzionalità | Descrizione |
|---|---|
| **Crea file** | Scegli tra decine di modelli (dotfile, script, config, web, dati, sistema, documenti) o crea un file vuoto con nome ed estensione personalizzati. |
| **Editor di testo** | Modifica il contenuto con supporto snippet (shebang, licenza, TODO, data/ora), copia, download del singolo file e scorciatoia `Ctrl/Cmd + S`. |
| **Anteprima live** | Visualizza HTML, SVG, Markdown, JSON, CSV, ICS, VCF e altri formati direttamente nell'app, con editor e anteprima in split screen su desktop. |
| **Esporta ZIP** | Scarica tutto il progetto in un unico archivio ZIP compresso (`fileforge-progetto.zip`), con opzioni fine-riga (LF/CRLF) e BOM. |
| **Salvataggio automatico** | I file vengono persistiti in `localStorage` con una stima difensiva della quota (~2 MB) e toast di avviso se si avvicina il limite. |
| **Zero server** | Nessun backend, nessuna registrazione, nessuna traccia fuori dal tuo dispositivo. |

## 🚀 Come funziona

1. Apri l'app (online o in locale).
2. Scegli un modello dalla barra laterale o crea un file personalizzato.
3. Modifica il contenuto nell'editor; usa la scheda **Anteprima** per vedere il risultato reso (HTML, SVG, Markdown, ecc.).
4. Scarica il singolo file con il pulsante download, oppure esporta l'intero progetto in **ZIP**.
5. Il lavoro resta salvato automaticamente nel browser finché non cancelli i dati del sito.

## 💻 Installazione locale (senza visitare la versione online)

Se preferisci non usare la versione online, puoi eseguire FileForge sul tuo computer:

### Prerequisiti

- [Node.js](https://nodejs.org/) (consigliato v20 o superiore)
- npm, pnpm o yarn

### Avvio in sviluppo

```bash
git clone https://github.com/jeaders/FileForge.git
cd FileForge
npm install
npm run dev        # http://localhost:5173
```

### Build di produzione

```bash
npm run typecheck  # TypeScript in strict mode
npm run test       # suite di test
npm run build      # produce dist/index.html (bundle unico, pronto per host statico)
npm run preview    # serve il build in locale su http://localhost:4173
```

Il bundle di produzione è un unico file `dist/index.html` (grazie a `vite-plugin-singlefile`): puoi caricarlo su qualsiasi host statico (Netlify, Vercel, GitHub Pages, nginx, ecc.) senza configurazione aggiuntiva.

### Script disponibili

| Comando | Effetto |
|---|---|
| `npm run dev` | Server di sviluppo con hot reload (`:5173`) |
| `npm run build` | Build produzione in `dist/` |
| `npm run preview` | Serve il build in locale (`:4173`) |
| `npm run typecheck` | Controllo tipi TypeScript strict |
| `npm run test` | Esegue la suite di test (vitest) |
| `npm run test:watch` | Test in modalità watch |

## 🔒 Privacy e sicurezza

- Tutto avviene **lato client**: nessun file viene caricato su server, nessun account richiesto.
- I progetti sono memorizzati in `localStorage` del browser (limite difensivo ~2 MB).
- Usa l'**esportazione ZIP** per fare backup dei tuoi file e importarli su un altro dispositivo o browser.

## 🛠️ Stack tecnologico

- React 19 + TypeScript (strict)
- Vite 7 + Tailwind CSS 4
- lucide-react (icone)
- JSZip (esportazione ZIP)
- marked (anteprima Markdown)
- vite-plugin-singlefile (bundle singolo `index.html`)
- Vitest (test)

## 👤 Autore

Realizzato da **Alex Mirici — Web Developer**.

## 📄 Licenza e contributi

FileForge è rilasciato sotto la [Licenza MIT](LICENSE). Per contribuire, apri una issue o una pull request: consulta [CONTRIBUTING.md](CONTRIBUTING.md) e il [Codice di Condotta](CODE_OF_CONDUCT.md). Per segnalazioni di sicurezza vedi [SECURITY.md](SECURITY.md).

© 2026 Alex Mirici Web Developer. Tutti i diritti riservati.
