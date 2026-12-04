#!/usr/bin/env bash
# D366 — joue, EN SÉRIE, après le code : la campagne du lot (`neutralize-r68.py --int --e2e`), `neutralize-r67.py --int --e2e` (ancres corrigées, rejouée EN ENTIER), puis les autres campagnes désignées par lancer-touchees.py sur 28dfc0e (rang23, s9, solid-s5b) par le lanceur.
# Copie de docs/preuves/D366/outillage/campagnes-r6/jouer-campagnes-r6.sh (pièce, D291) : seules les lignes de campagnes changent. Avant et après chaque campagne : l'état machine, les ports, l'attestation de l'arbre. BATTERIE ⇒ arrêt AVANT la campagne suivante (R-9).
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
jouer r68-int-e2e python -X utf8 neutralisation/neutralize-r68.py --int --e2e
jouer r67-int-e2e python -X utf8 neutralisation/neutralize-r67.py --int --e2e
jouer lanceur python -X utf8 docs/preuves/D355/neutralisation/lancer-touchees.py 28dfc0eb39496be0a4d06c71b22f5a92b5e6786f "$OUT/lanceur" --sauf neutralize-r67.py,neutralize-r68.py
empreintes "empreintes-harnais-apres$([ "$SEULES" != "  " ] && echo -reprise-$(date +%H%M%S)).txt"
echo "FIN $(etat) — $(arbre)" >> "$OUT/_index.txt"
