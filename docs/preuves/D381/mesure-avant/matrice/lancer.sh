#!/usr/bin/env bash
# D381 — lance la MATRICE (méthode × corps × écart) contre le VRAI serveur d'API, garde le brut HORS dépôt, verse une sortie FILTRÉE et les empreintes des fichiers joués.
# Pièce versée, jamais promue en instrument (D291). Patron : docs/preuves/D343/reproduction/lancer-repro.sh.
#
# MODE D'EMPLOI : depuis la RACINE, `bash docs/preuves/D381/mesure-avant/matrice/lancer.sh <dossier-brut-hors-depot>`
# CE QUE LA SORTIE VERSÉE CONTIENT : l'en-tête (SHA, arbre, état machine avant/après, versions, empreinte du brut), puis la sortie de Playwright SANS les lignes `[WebServer]` (jetons, D200).
BRUT_DIR="$1"
[ -n "$BRUT_DIR" ] || { echo "usage: lancer.sh <dossier-brut-hors-depot>"; exit 2; }
cd "$(git rev-parse --show-toplevel)" || exit 2
case "$BRUT_DIR" in "$(pwd)"*) echo "REFUS : le dossier du brut doit être HORS du dépôt"; exit 2;; esac
mkdir -p "$BRUT_DIR"
DOSSIER="docs/preuves/D381/mesure-avant/matrice"
BRUT="$BRUT_DIR/matrice-brut.txt"

etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'
}
PORT_API="${E2E_API_PORT:-3101}"
OCCUPE="$(powershell.exe -NoProfile -Command "if (Get-NetTCPConnection -LocalPort $PORT_API -State Listen -EA 0) { 'OUI' } else { 'NON' }" | tr -d '\r')"
[ "$OCCUPE" = "NON" ] || { echo "REFUS : le port $PORT_API est occupé — la matrice mesurerait un autre serveur"; exit 3; }
docker ps --filter name=zwadj-db --filter status=running --format '{{.Names}}' | grep -q zwadj-db || { echo "REFUS : le conteneur zwadj-db n'est pas Up"; exit 3; }

AVANT="$(etat)"
SHA="$(git rev-parse HEAD)"
ARBRE="$(git status --short | tr '\n' ';')"
export D381_BRAS="$(pwd)/$DOSSIER/bras.mjs"
export D381_API="http://localhost:$PORT_API"
export D381_SORTIE_TEST="$BRUT_DIR/test-results-matrice"
( cd e2e && pnpm exec playwright test --config "../$DOSSIER/repro.config.ts" ) > "$BRUT" 2>&1
CODE=$?
APRES="$(etat)"
SANS_ANSI="$(sed -E 's/\x1b\[[0-9;]*m//g' "$BRUT")"
N_SERVEUR="$(printf '%s\n' "$SANS_ANSI" | grep -c '^\[WebServer\]')"
FILTRE="$(printf '%s\n' "$SANS_ANSI" | grep -v '^\[WebServer\]')"
if printf '%s\n' "$FILTRE" | grep -q -E 'token=[A-Za-z0-9_-]{16,}'; then echo "ARRÊT : un jeton est resté dans la sortie filtrée — rien n'est versé"; exit 4; fi
{
  echo "D381 — matrice méthode × corps × écart — $(date '+%d/%m/%Y %H:%M:%S')"
  echo "SHA: $SHA"
  echo "arbre (git status --short): [$ARBRE]"
  echo "état machine AVANT: $AVANT"
  echo "état machine APRÈS: $APRES"
  echo "node $(node --version) · playwright $(node -p "require('./e2e/node_modules/@playwright/test/package.json').version") · undici $(node -p "process.versions.undici")"
  echo "commande: cd e2e && pnpm exec playwright test --config ../$DOSSIER/repro.config.ts"
  echo "code de sortie de Playwright: $CODE"
  echo "brut (HORS dépôt): $(wc -c < "$BRUT") octets, sha256 $(sha256sum "$BRUT" | cut -d' ' -f1)"
  echo "lignes [WebServer] retirées de cette pièce (jetons, D200): $N_SERVEUR"
  echo "────────────────────────────────────────────────────────────────"
  printf '%s\n' "$FILTRE"
} > "$DOSSIER/matrice-sortie.txt"
{
  for f in bras.mjs matrice.repro.ts repro.config.ts lancer.sh; do printf '%s  %s/%s\n' "$(sha256sum "$DOSSIER/$f" | cut -d' ' -f1)" "$DOSSIER" "$f"; done
} > "$DOSSIER/matrice-empreintes.txt"
echo "code Playwright: $CODE — sortie: $DOSSIER/matrice-sortie.txt"
exit "$CODE"
