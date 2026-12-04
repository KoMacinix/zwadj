#!/usr/bin/env bash
# D366 — rejoue EN SÉRIE, ENTIÈRES, les six campagnes dont le contrôle de périmètre vient d'être borné (R-6) : r61, r62, r63, r64, r66 en --e2e ; r67 en --int --e2e.
# Adapté de docs/preuves/D365/neutralisation/construction/jouer-campagnes.sh (pièce, jamais promue en instrument, D291). Avant et après chaque campagne : l'état machine, les ports de l'e2e et l'attestation de
# l'arbre (git status --porcelain vide, HEAD inchangé). Un poste sur BATTERIE arrête tout (R-9) AVANT la campagne suivante. Les empreintes de TOUS les harnais sont relevées avant et après. Les journaux vont HORS dépôt (le premier
# argument). Les noms de campagnes à jouer peuvent être passés après le dossier (reprise partielle) ; sans eux, toutes.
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
  grep -E "garde\(s\) (mordue|neutralisée)|contrôle R-|ERREUR DE SCRIPT|MUTATION NON POSÉE|ABANDON|PRÉ-VOL|^✗" "$OUT/$nom.log" | tail -30 | cut -c1-300 | sed 's/^/      /' >> "$OUT/_index.txt"
}
empreintes "empreintes-harnais-avant$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
jouer r61-e2e python -X utf8 neutralisation/neutralize-r61.py --e2e
jouer r62-e2e python -X utf8 neutralisation/neutralize-r62.py --e2e
jouer r63-e2e python -X utf8 neutralisation/neutralize-r63.py --e2e
jouer r64-e2e python -X utf8 neutralisation/neutralize-r64.py --e2e
jouer r66-e2e python -X utf8 neutralisation/neutralize-r66.py --e2e
jouer r67-int-e2e python -X utf8 neutralisation/neutralize-r67.py --int --e2e
empreintes "empreintes-harnais-apres$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
