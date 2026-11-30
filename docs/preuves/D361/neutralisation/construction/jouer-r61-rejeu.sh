#!/usr/bin/env bash
# D361 — REJOUE EN ENTIER la campagne `neutralize-r61.py --e2e` : sa première passe (jouer-campagnes.sh) a été arrêtée par le harnais sur une mesure NON DÉMARRÉE (le préchauffage de l e2e en net::ERR_NETWORK_IO_SUSPENDED, le poste en veille moderne de 13:04 à 14:06, journal système). Même harnais, même empreinte.
# r61, r62 en --e2e, adm2 en --int --e2e, r33, r39, r58 en --int, à part. Adapté de docs/preuves/D360/neutralisation/construction/jouer-touchees.sh (pièce, jamais promue en instrument, D291).
# Avant et après chaque campagne : l'état machine et l'attestation de l'arbre (git status --porcelain vide, HEAD inchangé). Un poste sur BATTERIE arrête tout (R-9). Les empreintes de TOUS les harnais sont relevées
# avant et après. Les journaux vont HORS dépôt (le premier argument) ; ce qui est versé en est la copie MASQUÉE.
OUT="$1"
cd "$(git rev-parse --show-toplevel)" || exit 2
mkdir -p "$OUT"
etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'
}
arbre() { echo "HEAD $(git rev-parse --short HEAD) · porcelain [$(git status --porcelain | wc -l) ligne(s)]"; }
empreintes() { sha256sum neutralisation/neutralize-*.py > "$OUT/$1"; echo "    empreintes des harnais ($1) : $(wc -l < "$OUT/$1") fichier(s)" >> "$OUT/_index.txt"; }
jouer() {
  local nom="$1"; shift
  local e; e="$(etat)"
  echo "=== $nom — départ — $e — $(arbre)" >> "$OUT/_index.txt"
  case "$e" in *BATTERIE*) echo "ARRÊT : batterie (R-9)" >> "$OUT/_index.txt"; exit 3;; esac
  local t0=$(date +%s)
  "$@" > "$OUT/$nom.log" 2>&1
  local code=$?
  echo "    $nom : code $code · $(( $(date +%s) - t0 )) s · fin — $(etat) — $(arbre)" >> "$OUT/_index.txt"
  grep -E "garde\(s\) mordue|campagne\(s\) concernée|code [0-9] ·|ERREUR|ABANDON|PRÉ-VOL" "$OUT/$nom.log" | tail -14 | sed 's/^/      /' >> "$OUT/_index.txt"
}
empreintes empreintes-harnais-avant.txt
jouer r61-e2e-rejeu python -X utf8 neutralisation/neutralize-r61.py --e2e
empreintes empreintes-harnais-apres.txt
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
