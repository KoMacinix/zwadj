#!/usr/bin/env bash
# D369 — joue, EN SÉRIE, après le code : la campagne du lot (`neutralize-r71.py --int --e2e`) puis les autres campagnes désignées par lancer-touchees.py sur 84bc3bc, chacune en son mode le plus complet, puis la désignation
# relue sur le même arbre. Copie de docs/preuves/D368/neutralisation/construction/jouer-campagnes-r70.sh (pièce, D291) : seules cette phrase et les lignes de campagnes changent. Avant et après chaque campagne : l'état machine, les ports,
# l'attestation de l'arbre. BATTERIE ⇒ arrêt AVANT la campagne suivante (R-9). Une liste de noms en arguments ne joue qu'eux (reprise déclarée).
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
jouer r71-e2e python -X utf8 neutralisation/neutralize-r71.py --int --e2e
jouer r70-e2e python -X utf8 neutralisation/neutralize-r70.py --e2e
jouer r69-e2e python -X utf8 neutralisation/neutralize-r69.py --e2e
jouer r61-e2e python -X utf8 neutralisation/neutralize-r61.py --int --e2e
jouer r62-e2e python -X utf8 neutralisation/neutralize-r62.py --int --e2e
jouer r63-e2e python -X utf8 neutralisation/neutralize-r63.py --int --e2e
jouer r64-e2e python -X utf8 neutralisation/neutralize-r64.py --int --e2e
jouer r65-e2e python -X utf8 neutralisation/neutralize-r65.py --int --e2e
jouer r66-e2e python -X utf8 neutralisation/neutralize-r66.py --int --e2e
jouer r67-e2e python -X utf8 neutralisation/neutralize-r67.py --int --e2e
jouer adm2-e2e python -X utf8 neutralisation/neutralize-adm2.py --int --e2e
jouer r33-int python -X utf8 neutralisation/neutralize-r33.py --int
jouer r38 python -X utf8 neutralisation/neutralize-r38.py
jouer r39-int python -X utf8 neutralisation/neutralize-r39.py --int
jouer r44-int python -X utf8 neutralisation/neutralize-r44.py --int
jouer r56-int python -X utf8 neutralisation/neutralize-r56.py --int
jouer r57-int python -X utf8 neutralisation/neutralize-r57.py --int
jouer r58-int python -X utf8 neutralisation/neutralize-r58.py --int
jouer r59-int python -X utf8 neutralisation/neutralize-r59.py --int
jouer designation python -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py 84bc3bc8579cac119c4b4b6374eeefd85d3d5e9c "$OUT/designation" --liste
empreintes "empreintes-harnais-apres$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
