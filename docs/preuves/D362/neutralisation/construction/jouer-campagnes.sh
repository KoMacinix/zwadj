#!/usr/bin/env bash
# D362 — joue, EN SÉRIE, la campagne du lot (`neutralize-r64.py --e2e`, ses 72 cibles) puis les campagnes que le lot touche (désignées par lancer-touchees.py, extension 4 de la table) : quatorze par le lanceur
# (fc5, fc6, fp1, fp2, fp3, journey, r29, r30, r32, r37, r38, r47, r54, s9) ; à part, en mode complet : r61, r62, r63, r26, r49, pub1 en --e2e, adm2 en --int --e2e, r33, r39, r41, r42, r43, r58 en --int.
# Adapté de docs/preuves/D361/neutralisation/construction/jouer-campagnes.sh (pièce, jamais promue en instrument, D291). Avant et après chaque campagne : l'état machine, les ports de l'e2e et l'attestation de
# l'arbre (git status --porcelain vide, HEAD inchangé). Un poste sur BATTERIE arrête tout (R-9). Les empreintes de TOUS les harnais sont relevées avant et après. Les journaux vont HORS dépôt (le premier
# argument) ; ce qui est versé en est la copie MASQUÉE. Les noms de campagnes à jouer peuvent être passés après le dossier (reprise partielle) ; sans eux, toutes.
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
  case "$e" in *BATTERIE*) echo "ARRÊT : batterie (R-9)" >> "$OUT/_index.txt"; exit 3;; esac
  local t0=$(date +%s)
  "$@" > "$OUT/$nom.log" 2>&1
  local code=$?
  echo "    $nom : code $code · $(( $(date +%s) - t0 )) s · fin — $(etat) — $(arbre)" >> "$OUT/_index.txt"
  grep -E "garde\(s\) (mordue|neutralisée)|campagne\(s\) concernée|code [0-9] · [0-9]+ s|ERREUR DE SCRIPT|MUTATION NON POSÉE|ABANDON|PRÉ-VOL" "$OUT/$nom.log" | tail -40 | cut -c1-260 | sed 's/^/      /' >> "$OUT/_index.txt"
}
DEPART=1f55363141a641daa9ee4bda08974c008d2492e1
empreintes "empreintes-harnais-avant$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
jouer r64-e2e python -X utf8 neutralisation/neutralize-r64.py --e2e
jouer lanceur python -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py "$DEPART" "$OUT/lanceur" --sauf neutralize-adm2.py,neutralize-pub1.py,neutralize-r26.py,neutralize-r33.py,neutralize-r39.py,neutralize-r41.py,neutralize-r42.py,neutralize-r43.py,neutralize-r49.py,neutralize-r58.py,neutralize-r61.py,neutralize-r62.py,neutralize-r63.py,neutralize-r64.py
jouer r61-e2e python -X utf8 neutralisation/neutralize-r61.py --e2e
jouer r62-e2e python -X utf8 neutralisation/neutralize-r62.py --e2e
jouer r63-e2e python -X utf8 neutralisation/neutralize-r63.py --e2e
jouer r26-e2e python -X utf8 neutralisation/neutralize-r26.py --e2e
jouer r49-e2e python -X utf8 neutralisation/neutralize-r49.py --e2e
jouer pub1-e2e python -X utf8 neutralisation/neutralize-pub1.py --e2e
jouer adm2-int-e2e python -X utf8 neutralisation/neutralize-adm2.py --int --e2e
jouer r33-int python -X utf8 neutralisation/neutralize-r33.py --int
jouer r39-int python -X utf8 neutralisation/neutralize-r39.py --int
jouer r41-int python -X utf8 neutralisation/neutralize-r41.py --int
jouer r42-int python -X utf8 neutralisation/neutralize-r42.py --int
jouer r43-int python -X utf8 neutralisation/neutralize-r43.py --int
jouer r58-int python -X utf8 neutralisation/neutralize-r58.py --int
empreintes "empreintes-harnais-apres$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
