#!/usr/bin/env bash
# D369 — (copie de docs/preuves/D368/neutralisation/construction/jouer-portes-r70.sh, pièce ; seule cette phrase change) les six portes (pilote de D340, non modifié) puis, si elles sont toutes à 0, une SECONDE passe `pnpm test:e2e` seule (deux passes vertes consécutives). Sur batterie : rien n'est lancé (R-9). Journaux HORS dépôt.
OUT="$1"
cd "$(git rev-parse --show-toplevel)" || exit 2
etat() { powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; $p=@(Get-NetTCPConnection -State Listen -EA 0 | Where-Object { 3100,3101,5273,5274 -contains $_.LocalPort }).Count; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5} | ports de l''e2e occupes {6}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count, $p' | tr -d '\r'; }
bash docs/preuves/D340/portes/passe-secteur.sh "$OUT/passe-1"
echo "pilote code $?" > "$OUT/_index-seconde.txt"
cat "$OUT/passe-1/_index.txt"
if grep -q "code de sortie [1-9]" "$OUT/passe-1/_index.txt" || grep -q REFUS "$OUT/passe-1/_index.txt"; then echo "seconde passe NON lancée : une porte de la première n'est pas à 0" >> "$OUT/_index-seconde.txt"; exit 1; fi
a="$(etat)"; echo "seconde passe e2e — départ — $a — HEAD $(git rev-parse HEAD) — porcelain [$(git status --porcelain | wc -l)]" >> "$OUT/_index-seconde.txt"
case "$a" in *BATTERIE*) echo "ARRÊT : batterie (R-9)" >> "$OUT/_index-seconde.txt"; exit 3;; esac
t0=$(date +%s)
( while [ ! -f "$OUT/ARRET2" ]; do etat >> "$OUT/etat-machine-seconde.txt"; sleep 30; done ) &
pnpm test:e2e > "$OUT/test-e2e-seconde.txt" 2>&1
code=$?
touch "$OUT/ARRET2"
echo "    seconde passe e2e : code de sortie $code · durée $(( $(date +%s) - t0 )) s · fin — $(etat) — porcelain [$(git status --porcelain | wc -l)]" >> "$OUT/_index-seconde.txt"
echo "échantillons sur BATTERIE pendant la seconde passe : $(grep -c BATTERIE "$OUT/etat-machine-seconde.txt") sur $(wc -l < "$OUT/etat-machine-seconde.txt")" >> "$OUT/_index-seconde.txt"
cat "$OUT/_index-seconde.txt"
