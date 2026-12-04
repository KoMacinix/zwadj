#!/usr/bin/env bash
# D365 — la passe des six portes (pilote versé de D340, qui refuse sur batterie) puis la SECONDE passe e2e consécutive. Sortie HORS dépôt (premier argument). Adapté de la pièce de D364 (D291).
OUT="$1"
cd "$(git rev-parse --show-toplevel)" || exit 2
mkdir -p "$OUT"
etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'
}
bash docs/preuves/D340/portes/passe-secteur.sh "$OUT"
[ -f "$OUT/FIN" ] && grep -q "^REFUS" "$OUT/FIN" && exit 3
A="$(etat)"
case "$A" in *BATTERIE*) echo "AVANT: $A — SUR BATTERIE, la seconde passe n'est pas lancée (R-9)" > "$OUT/test-e2e-passe-2-etat.txt"; exit 3;; esac
echo "AVANT: $A · arbre [$(git status --porcelain | wc -l) ligne(s)] · HEAD $(git rev-parse --short HEAD)" > "$OUT/test-e2e-passe-2-etat.txt"
t0=$(date +%s)
pnpm test:e2e > "$OUT/test-e2e-passe-2.txt" 2>&1
code=$?
echo "test:e2e passe 2 : code $code · $(( $(date +%s) - t0 )) s" >> "$OUT/test-e2e-passe-2-etat.txt"
echo "APRÈS: $(etat) · arbre [$(git status --porcelain | wc -l) ligne(s)]" >> "$OUT/test-e2e-passe-2-etat.txt"
cat "$OUT/_index.txt" "$OUT/test-e2e-passe-2-etat.txt"
