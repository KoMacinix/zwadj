#!/usr/bin/env bash
# D361 — joue, EN SÉRIE, la campagne du lot (`neutralize-r63.py --e2e`, ses 31 cibles) puis les campagnes que le lot touche (désignées par lancer-touchees.py, extension 4 de la table) : r32 et r38 par le lanceur ;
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
jouer r63-e2e python -X utf8 neutralisation/neutralize-r63.py --e2e
jouer lanceur python -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py 588dfeb5f873af720f79a6c4d506b3bc9c0a3ff5 "$OUT/lanceur" --sauf neutralize-adm2.py,neutralize-r33.py,neutralize-r39.py,neutralize-r58.py,neutralize-r61.py,neutralize-r62.py,neutralize-r63.py
jouer r61-e2e python -X utf8 neutralisation/neutralize-r61.py --e2e
jouer r62-e2e python -X utf8 neutralisation/neutralize-r62.py --e2e
jouer adm2-int-e2e python -X utf8 neutralisation/neutralize-adm2.py --int --e2e
jouer r33-int python -X utf8 neutralisation/neutralize-r33.py --int
jouer r39-int python -X utf8 neutralisation/neutralize-r39.py --int
jouer r58-int python -X utf8 neutralisation/neutralize-r58.py --int
empreintes empreintes-harnais-apres.txt
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
