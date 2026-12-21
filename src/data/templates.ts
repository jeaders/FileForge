export type Category = 'Tutti' | 'Dotfile' | 'Script' | 'Config' | 'Web' | 'Dati' | 'Sistema' | 'Documenti';

export type PreviewKind = 'html' | 'svg' | 'markdown' | 'json' | 'csv' | 'ics' | 'vcf' | 'xml' | 'text';

export interface FileTemplate {
  id: string;
  name: string;
  filename: string;
  category: Exclude<Category, 'Tutti'>;
  description: string;
  content: string;
  preview: PreviewKind;
  badge?: string;
}

export const CATEGORIES: Category[] = ['Tutti', 'Dotfile', 'Script', 'Config', 'Web', 'Dati', 'Sistema', 'Documenti'];

export const TEMPLATES: FileTemplate[] = [
  // ── DOTFILE ────────────────────────────────────────────────────────────────
  {
    id: 'gitignore', name: '.gitignore', filename: '.gitignore', category: 'Dotfile',
    description: 'Esclude node_modules, build e file sensibili dal repository',
    preview: 'text', badge: 'Git',
    content: `# Dipendenze e build
node_modules/
dist/
build/
.next/
out/
*.log

# Variabili d'ambiente e segreti
.env
.env.local
.env.*.local

# Sistema operativo
.DS_Store
Thumbs.db
desktop.ini

# Editor
.vscode/
.idea/
*.swp
`,
  },
  {
    id: 'env', name: '.env', filename: '.env', category: 'Dotfile',
    description: 'Variabili d’ambiente locali (file nascosto)',
    preview: 'text', badge: 'Secrets',
    content: `# Copia da .env.example e inserisci i tuoi valori
APP_NAME=FileForge
APP_ENV=development
PORT=3000

DATABASE_URL=postgres://user:password@localhost:5432/mydb
API_KEY=inserisci_la_tua_chiave
JWT_SECRET=genera_una_stringa_casuale_lunga
`,
  },
  {
    id: 'env-example', name: '.env.example', filename: '.env.example', category: 'Dotfile',
    description: 'Template sicuro di variabili d’ambiente da condividere',
    preview: 'text', badge: 'Git',
    content: `APP_NAME=my-app
APP_ENV=development
PORT=3000
DATABASE_URL=
API_KEY=
JWT_SECRET=
`,
  },
  {
    id: 'htaccess', name: '.htaccess', filename: '.htaccess', category: 'Dotfile',
    description: 'Rewrite URL, HTTPS e header di sicurezza per Apache',
    preview: 'text', badge: 'Apache',
    content: `RewriteEngine On

# Forza HTTPS
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Reindirizza tutto a index.html (SPA)
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]

# Header di sicurezza
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>

Options -Indexes
`,
  },
  {
    id: 'editorconfig', name: '.editorconfig', filename: '.editorconfig', category: 'Dotfile',
    description: 'Regole di indentazione coerenti tra tutti gli editor',
    preview: 'text', badge: 'Editor',
    content: `root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.py]
indent_size = 4

[Makefile]
indent_style = tab
`,
  },
  {
    id: 'dockerignore', name: '.dockerignore', filename: '.dockerignore', category: 'Dotfile',
    description: 'Riduce il contesto di build Docker',
    preview: 'text', badge: 'Docker',
    content: `node_modules
.git
.gitignore
.env*
dist
build
*.log
.DS_Store
`,
  },
  {
    id: 'npmrc', name: '.npmrc', filename: '.npmrc', category: 'Dotfile',
    description: 'Configurazione npm per registry o token privati',
    preview: 'text', badge: 'npm',
    content: `save-exact=true
engine-strict=true
fund=false
audit=true
`,
  },

  // ── SCRIPT ─────────────────────────────────────────────────────────────────
  {
    id: 'bash', name: 'setup.sh', filename: 'setup.sh', category: 'Script',
    description: 'Script Bash eseguibile con shebang e gestione errori',
    preview: 'text', badge: 'Linux / macOS',
    content: `#!/usr/bin/env bash
set -euo pipefail

echo "🚀 Avvio installazione..."

# Aggiorna i pacchetti (Ubuntu / Debian)
if command -v apt-get >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y git curl
fi

# Crea le cartelle di progetto
mkdir -p ./src ./config ./logs

echo "✅ Fatto! Ricorda: chmod +x setup.sh"
`,
  },
  {
    id: 'batch', name: 'avvia.bat', filename: 'avvia.bat', category: 'Script',
    description: 'Batch Windows doppiamente cliccabile (usare CRLF + BOM)',
    preview: 'text', badge: 'Windows',
    content: `@echo off
chcp 65001 >nul
title Avvio progetto
echo Avvio in corso...

if not exist "node_modules" (
  echo Installazione dipendenze...
  call npm install
)

start "" http://localhost:3000
call npm run dev
pause
`,
  },
  {
    id: 'powershell', name: 'deploy.ps1', filename: 'deploy.ps1', category: 'Script',
    description: 'Script PowerShell per attività automatiche su Windows',
    preview: 'text', badge: 'Windows',
    content: `#requires -Version 5.1
$ErrorActionPreference = "Stop"

$Project = "C:\\progetti\\mio-app"
$Dest = "C:\\deploy\\mio-app"

Write-Host "Compilazione in corso..." -ForegroundColor Cyan
Set-Location $Project
npm run build

if (Test-Path $Dest) { Remove-Item $Dest -Recurse -Force }
Copy-Item "$Project\\dist" $Dest -Recurse
Write-Host "Deploy completato in $Dest" -ForegroundColor Green
`,
  },
  {
    id: 'python', name: 'script.py', filename: 'script.py', category: 'Script',
    description: 'Script Python con funzione main e type hints',
    preview: 'text', badge: 'Python',
    content: `#!/usr/bin/env python3
"""Breve descrizione dello script."""

from pathlib import Path


def main() -> None:
    cartella = Path(".").resolve()
    file_txt = list(cartella.glob("*.txt"))
    print(f"Trovati {len(file_txt)} file .txt in {cartella}")
    for f in file_txt:
        print(f" - {f.name} ({f.stat().st_size} byte)")


if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'command', name: 'backup.command', filename: 'backup.command', category: 'Script',
    description: 'Script macOS apribile con doppio clic dal Finder',
    preview: 'text', badge: 'macOS',
    content: `#!/bin/bash
cd "$(dirname "$0")" || exit 1

DATA=$(date +"%Y-%m-%d_%H-%M")
DEST="backup_$DATA.zip"

echo "Creazione di $DEST..."
zip -r "$DEST" . -x "*.DS_Store" "backup_*.zip"

echo "Backup completato: $DEST"
`,
  },
  {
    id: 'desktop', name: 'mio-app.desktop', filename: 'mio-app.desktop', category: 'Script',
    description: 'Lanciatore applicazioni per ambienti desktop Linux',
    preview: 'text', badge: 'Linux',
    content: `[Desktop Entry]
Version=1.0
Type=Application
Name=La mia app
Comment=Avvia la mia applicazione
Exec=/usr/bin/mio-app
Icon=mio-app
Terminal=false
Categories=Utility;Development;
`,
  },
  {
    id: 'registry', name: 'impostazioni.reg', filename: 'impostazioni.reg', category: 'Script',
    description: 'File di importazione registro di Windows',
    preview: 'text', badge: 'Windows',
    content: `Windows Registry Editor Version 5.00

; Aggiunge "Apri con VS Code" al menu contestuale delle cartelle
[HKEY_CLASSES_ROOT\\Directory\\shell\\VSCode]
@="Apri con VS Code"
"Icon"="C:\\\\Program Files\\\\Microsoft VS Code\\\\Code.exe"

[HKEY_CLASSES_ROOT\\Directory\\shell\\VSCode\\command]
@="\\"C:\\\\Program Files\\\\Microsoft VS Code\\\\Code.exe\\" \\"%1\\""
`,
  },

  // ── CONFIG ─────────────────────────────────────────────────────────────────
  {
    id: 'dockerfile', name: 'Dockerfile', filename: 'Dockerfile', category: 'Config',
    description: 'Immagine Docker multistage senza estensione',
    preview: 'text', badge: 'Docker',
    content: `FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
`,
  },
  {
    id: 'docker-compose', name: 'docker-compose.yml', filename: 'docker-compose.yml', category: 'Config',
    description: 'Servizi multi-contenitore con volumi e reti',
    preview: 'text', badge: 'Docker',
    content: `services:
  app:
    build: .
    ports:
      - "3000:80"
    environment:
      - NODE_ENV=production
    depends_on:
      - db
    restart: unless-stopped

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: admin
      POSTGRES_PASSWORD: \${DB_PASSWORD:-changeme}
      POSTGRES_DB: appdb
    volumes:
      - pgdata:/var/lib/postgresql/data

volumes:
  pgdata:
`,
  },
  {
    id: 'makefile', name: 'Makefile', filename: 'Makefile', category: 'Config',
    description: 'Comandi rapidi con tabulazioni reali (impossibile da smartphone)',
    preview: 'text', badge: 'Unix',
    content: `.PHONY: install dev build test clean

install:
	npm install

dev:
	npm run dev

build:
	npm run build

test:
	npm test

clean:
	rm -rf dist node_modules
`,
  },
  {
    id: 'package-json', name: 'package.json', filename: 'package.json', category: 'Config',
    description: 'Manifesto npm con script e dipendenze',
    preview: 'json', badge: 'Node',
    content: `{
  "name": "mio-progetto",
  "version": "1.0.0",
  "private": true,
  "description": "Creato con FileForge",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "typescript": "^5.7.0",
    "vite": "^7.0.0"
  }
}
`,
  },
  {
    id: 'tsconfig', name: 'tsconfig.json', filename: 'tsconfig.json', category: 'Config',
    description: 'Configurazione TypeScript per Vite / React',
    preview: 'json', badge: 'TS',
    content: `{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "include": ["src"]
}
`,
  },
  {
    id: 'github-action', name: '.github/workflows/ci.yml', filename: '.github/workflows/ci.yml', category: 'Config',
    description: 'Workflow GitHub Actions in percorso annidato',
    preview: 'text', badge: 'GitHub',
    content: `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - run: npm test
`,
  },
  {
    id: 'cargo', name: 'Cargo.toml', filename: 'Cargo.toml', category: 'Config',
    description: 'Manifesto di un progetto Rust',
    preview: 'text', badge: 'Rust',
    content: `[package]
name = "mio-progetto"
version = "0.1.0"
edition = "2021"
authors = ["Il tuo nome"]

[dependencies]
serde = { version = "1.0", features = ["derive"] }
tokio = { version = "1", features = ["full"] }

[profile.release]
opt-level = 3
lto = true
`,
  },
  {
    id: 'nginx', name: 'nginx.conf', filename: 'nginx.conf', category: 'Config',
    description: 'Reverse proxy e cache per nginx',
    preview: 'text', badge: 'Server',
    content: `server {
    listen 80;
    server_name esempio.it;
    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
`,
  },
  {
    id: 'android-manifest', name: 'AndroidManifest.xml', filename: 'AndroidManifest.xml', category: 'Sistema',
    description: 'Manifesto di un’app Android',
    preview: 'xml', badge: 'Android',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.esempio.miaapp">

    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:label="Mia App"
        android:theme="@style/Theme.MiaApp">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
  },
  {
    id: 'info-plist', name: 'Info.plist', filename: 'Info.plist', category: 'Sistema',
    description: 'Configurazione di un’app iOS / macOS',
    preview: 'xml', badge: 'iOS',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDisplayName</key>
	<string>Mia App</string>
	<key>CFBundleIdentifier</key>
	<string>com.esempio.miaapp</string>
	<key>CFBundleShortVersionString</key>
	<string>1.0.0</string>
	<key>LSRequiresIPhoneOS</key>
	<true/>
	<key>UIRequiredDeviceCapabilities</key>
	<array>
		<string>arm64</string>
	</array>
</dict>
</plist>
`,
  },

  // ── WEB ────────────────────────────────────────────────────────────────────
  {
    id: 'html', name: 'index.html', filename: 'index.html', category: 'Web',
    description: 'Pagina HTML5 completa con anteprima live',
    preview: 'html', badge: 'Live',
    content: `<!doctype html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>La mia pagina</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #0f1420; color: #e8edf7; font-family: system-ui, sans-serif; }
    .card { padding: 2.5rem; border: 1px solid #2c3547; border-radius: 18px;
      background: #171d29; text-align: center; max-width: 320px; }
    h1 { margin: 0 0 .5rem; font-size: 1.5rem; }
    p { color: #8b95ab; margin: 0 0 1.25rem; line-height: 1.5; }
    button { background: #f5b942; color: #11151e; border: 0; padding: .7rem 1.2rem;
      border-radius: 9px; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Ciao da FileForge 👋</h1>
    <p>Questa pagina è stata scritta interamente dal tuo smartphone.</p>
    <button onclick="this.textContent='Funziona! ✓'">Prova mi</button>
  </div>
</body>
</html>
`,
  },
  {
    id: 'css', name: 'style.css', filename: 'style.css', category: 'Web',
    description: 'Foglio di stile con variabili CSS e layout responsive',
    preview: 'text', badge: 'CSS',
    content: `:root {
  --bg: #0b0e14;
  --surface: #171d29;
  --accent: #f5b942;
  --text: #e6ebf5;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, sans-serif;
}

.container {
  max-width: 960px;
  margin: 0 auto;
  padding: 1.5rem;
}

@media (max-width: 640px) {
  .container { padding: 1rem; }
}
`,
  },
  {
    id: 'js', name: 'app.js', filename: 'app.js', category: 'Web',
    description: 'Modulo JavaScript con async/await ed eventi',
    preview: 'text', badge: 'JS',
    content: `// app.js
const API = "https://api.github.com/users";

async function caricaUtente(username) {
  const risposta = await fetch(\`\${API}/\${username}\`);
  if (!risposta.ok) throw new Error(\`Errore HTTP \${risposta.status}\`);
  return risposta.json();
}

document.addEventListener("DOMContentLoaded", () => {
  console.log("App pronta ✓");
});
`,
  },
  {
    id: 'svg', name: 'icona.svg', filename: 'icona.svg', category: 'Web',
    description: 'Vettore SVG con anteprima grafica immediata',
    preview: 'svg', badge: 'Live',
    content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f5b942"/>
      <stop offset="100%" stop-color="#4dd4c4"/>
    </linearGradient>
  </defs>
  <rect x="8" y="8" width="104" height="104" rx="26" fill="#171d29" stroke="url(#g)" stroke-width="4"/>
  <path d="M42 38 L28 60 L42 82 M78 38 L92 60 L78 82 M66 32 L54 88"
        fill="none" stroke="url(#g)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
`,
  },

  // ── DATI ───────────────────────────────────────────────────────────────────
  {
    id: 'json', name: 'dati.json', filename: 'dati.json', category: 'Dati',
    description: 'JSON validato con formattazione e anteprima',
    preview: 'json', badge: 'Validato',
    content: `{
  "progetto": "FileForge",
  "versione": "1.0.0",
  "funzionalita": ["file nascosti", "script", "zip", "anteprima"],
  "impostazioni": {
    "codifica": "UTF-8",
    "aCapo": "LF"
  },
  "attivo": true
}
`,
  },
  {
    id: 'csv', name: 'report.csv', filename: 'report.csv', category: 'Dati',
    description: 'Tabella CSV con anteprima a griglia',
    preview: 'csv', badge: 'Tabella',
    content: `nome,formato,dimensione,stato
README.md,Markdown,2.1 KB,pronto
.env,Dotfile,312 B,nascosto
setup.sh,Bash,540 B,eseguibile
docker-compose.yml,YAML,1.4 KB,pronto
`,
  },
  {
    id: 'yaml', name: 'config.yaml', filename: 'config.yaml', category: 'Dati',
    description: 'Configurazione YAML indentata',
    preview: 'text', badge: 'YAML',
    content: `app:
  nome: FileForge
  versione: 1.0.0
  debug: false

server:
  host: 0.0.0.0
  port: 8080

database:
  pool: 10
  timeout: 30s
`,
  },
  {
    id: 'ini', name: 'settings.ini', filename: 'settings.ini', category: 'Dati',
    description: 'File INI classico per applicazioni desktop',
    preview: 'text', badge: 'INI',
    content: `[Generale]
lingua=it
tema=scuro
avvio_automatico=false

[ Percorsi ]
cartella_dati=./data
cartella_log=./logs

[Rete]
timeout=15
ritenti=3
`,
  },
  {
    id: 'sql', name: 'schema.sql', filename: 'schema.sql', category: 'Dati',
    description: 'Schema database con tabelle e vincoli',
    preview: 'text', badge: 'SQL',
    content: `-- Schema iniziale
CREATE TABLE utenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  creato_il TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE file (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL,
  nome TEXT NOT NULL,
  contenuto TEXT,
  FOREIGN KEY (utente_id) REFERENCES utenti(id) ON DELETE CASCADE
);

CREATE INDEX idx_file_utente ON file(utente_id);
`,
  },
  {
    id: 'ics', name: 'evento.ics', filename: 'evento.ics', category: 'Dati',
    description: 'Evento calendario importabile su iOS / Android',
    preview: 'ics', badge: 'Calendario',
    content: `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//FileForge//IT
CALSCALE:GREGORIAN
BEGIN:VEVENT
UID:riunione-2026@fileforge.local
DTSTAMP:20260101T090000Z
DTSTART:20260315T100000Z
DTEND:20260315T110000Z
SUMMARY:Revisione progetto
DESCRIPTION:Porta i file creati con FileForge
LOCATION:Online
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR
`,
  },
  {
    id: 'vcf', name: 'contatto.vcf', filename: 'contatto.vcf', category: 'Dati',
    description: 'Scheda contatto importabile nella Rubrica',
    preview: 'vcf', badge: 'Rubrica',
    content: `BEGIN:VCARD
VERSION:3.0
N:Rossi;Mario;;;
FN:Mario Rossi
ORG:Studio Creativo
TITLE:Sviluppatore
TEL;TYPE=CELL:+39 333 1234567
EMAIL;TYPE=INTERNET:mario.rossi@esempio.it
URL:https://esempio.it
NOTE:Contatto creato con FileForge
END:VCARD
`,
  },
  {
    id: 'srt', name: 'sottotitoli.srt', filename: 'sottotitoli.srt', category: 'Dati',
    description: 'Sottotitoli sincronizzati per video',
    preview: 'text', badge: 'Video',
    content: `1
00:00:01,000 --> 00:00:04,000
Benvenuti in FileForge.

2
00:00:04,500 --> 00:00:08,000
Crea qualsiasi file, anche dal tuo smartphone.

3
00:00:08,500 --> 00:00:11,000
Esporta tutto in un unico ZIP.
`,
  },

  // ── DOCUMENTI ──────────────────────────────────────────────────────────────
  {
    id: 'readme', name: 'README.md', filename: 'README.md', category: 'Documenti',
    description: 'Documentazione Markdown con anteprima renderizzata',
    preview: 'markdown', badge: 'Live',
    content: `# Mio Progetto

Breve descrizione di cosa fa e come si usa.

## Installazione

\`\`\`bash
npm install
npm run dev
\`\`\`

## Funzionalità

- Creazione di file da smartphone
- Anteprima in tempo reale
- Esportazione ZIP

> Realizzato con **FileForge**
`,
  },
  {
    id: 'txt', name: 'appunti.txt', filename: 'appunti.txt', category: 'Documenti',
    description: 'Classico file di testo semplice',
    preview: 'text', badge: 'TXT',
    content: `Appunti

Scrivi qui tutto quello che vuoi.
FileForge salva automaticamente il tuo lavoro in questo browser
e ti permette di scaricarlo quando vuoi.

- [ ] Primo elemento
- [ ] Secondo elemento
`,
  },
  {
    id: 'rtf', name: 'documento.rtf', filename: 'documento.rtf', category: 'Documenti',
    description: 'Rich Text Format apribile da Word e Pages',
    preview: 'text', badge: 'RTF',
    content: `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Arial;}}
\\f0\\fs24\\b Documento RTF\\b0\\par
\\par
Questo file \'e8 stato creato con FileForge dal tuo smartphone.\\par
\\par
\\b Formati supportati:\\b0\\par
- Grassetto, corsivo e sottolineato\\par
- Apertura in Word, Pages e LibreOffice\\par
}`,
  },
];

export function getTemplateById(id: string): FileTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function inferPreviewKind(filename: string): PreviewKind {
  const lower = filename.toLowerCase();
  const ext = lower.includes('.') ? lower.split('.').pop()! : lower;
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'svg') return 'svg';
  if (ext === 'md' || ext === 'markdown') return 'markdown';
  if (ext === 'json' || ext === 'webmanifest' || ext === 'jsonc') return 'json';
  if (ext === 'csv' || ext === 'tsv') return 'csv';
  if (ext === 'ics' || ext === 'ical') return 'ics';
  if (ext === 'vcf' || ext === 'vcard') return 'vcf';
  if (ext === 'xml' || ext === 'plist' || ext === 'svg') return 'xml';
  return 'text';
}
