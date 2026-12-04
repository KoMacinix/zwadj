#!/usr/bin/env bash
# D367 — joue, EN SÉRIE, après le code : la campagne du lot (`neutralize-r69.py --e2e`) puis les trois autres campagnes désignées par lancer-touchees.py sur 8542546, chacune en son mode le plus complet (r64 --e2e, r26 --e2e, r42 --int), puis la désignation relue sur le même arbre.
# Copie de docs/preuves/D366/neutralisation/construction/jouer-campagnes-r68.sh (pièce, D291) : seules les lignes de campagnes changent. Avant et après chaque campagne : l'état machine, les ports, l'attestation de l'arbre. BATTERIE ⇒ arrêt AVANT la campagne suivante (R-9).
OUT="$1"; shift
SEULES=" $* "
cd "$(git rev-parse --show-toplevel)" || exit 2
mkdir -p "$OUT"
etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; $p=@(Get-NetTCPConnection -State Listen -EA 0 | Where-Object { 3001,3100,3101,5173,5273,5274 -contains $_.LocalPort }).Count; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5} | ports de l''e2e occupés {6}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count, $p' | tr -d '\r'
}
arbre() { echo "HEAD $(git rev-parse --short HEAD) · porcelain [$(git status --porcelain | wc -l) ligne(s)]"; }
empreintes() { sha256sum neutralisation/neutralize-*.py > "$OUT/$1"; echo "    empreintes des harnais ($1) : $(wc -l < "$OUT/$1") fichier(s)" >> "$OUT/_index.txt"; }
jouer() {
  local nom="$1"; shift
  if [ "$SEULES" != "  " ] && [[ "$SEULES" != *" $nom "* ]]; then return; fi
  local e; e="$(etat)"
  echo "=== $nom — départ — $e — $(arbre)" >> "$OUT/_index.txt"
  case "$e" in *BATTERIE*) echo "ARRÊT : batterie (R-9) avant $nom" >> "$OUT/_index.txt"; exit 3;; esac
  local t0=$(date +%s)
  "$@" > "$OUT/$nom.log" 2>&1
  local code=$?
  echo "    $nom : code $code · $(( $(date +%s) - t0 )) s · fin — $(etat) — $(arbre)" >> "$OUT/_index.txt"
  grep -E "garde\(s\) (mordue|neutralisée)|campagne\(s\) concernée|code [0-9] · [0-9]+ s|contrôle R-|ERREUR DE SCRIPT|MUTATION NON POSÉE|ABANDON|PRÉ-VOL|^✗" "$OUT/$nom.log" | tail -30 | cut -c1-300 | sed 's/^/      /' >> "$OUT/_index.txt"
}
empreintes "empreintes-harnais-avant$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
jouer r69-e2e python -X utf8 neutralisation/neutralize-r69.py --e2e
jouer r64-e2e python -X utf8 neutralisation/neutralize-r64.py --e2e
jouer r26-e2e python -X utf8 neutralisation/neutralize-r26.py --e2e
jouer r42-int python -X utf8 neutralisation/neutralize-r42.py --int
jouer designation python -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py 85425465558e203c89907ae3b302a48b7dd81383 "$OUT/designation" --liste
empreintes "empreintes-harnais-apres$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
