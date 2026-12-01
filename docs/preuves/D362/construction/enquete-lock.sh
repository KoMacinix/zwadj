#!/usr/bin/env bash
# D362 — l'échec de `staff-lock.test.tsx` (test « la session a expiré … la lecture périodique COUVRE l'écran toute seule ») : vient-il du lot ? Quatre bras, MÊME nombre de passes, le fichier joué SEUL :
# code du lot (HEAD) et code d'AVANT (1f55363, mêmes dossiers remis par `git checkout`, restaurés ensuite), au repos puis sous une charge contrôlée (charge.ps1). L'arbre est attesté propre avant et après.
# Usage, depuis la RACINE : bash enquete-lock.sh <dossier hors dépôt> <passes par bras> <fils de charge>   — PIÈCE (D291).
OUT="$1"; N="${2:-20}"; FILS="${3:-12}"
SC="$(cd "$(dirname "$0")" && pwd)"
cd "$(git rev-parse --show-toplevel)" || exit 2
mkdir -p "$OUT"
DOSSIERS="apps/pro/src packages/i18n/messages"
DEPART=1f55363141a641daa9ee4bda08974c008d2492e1
[ -z "$(git status --porcelain)" ] || { echo "ABANDON : arbre non propre"; exit 2; }
echo "départ $(date -Iseconds) · HEAD $(git rev-parse --short HEAD) · $N passes par bras · charge $FILS fils" | tee "$OUT/_index.txt"
passes() {
  local bras="$1"
  for i in $(seq 1 "$N"); do
    pnpm --filter @zwadj/pro exec vitest run src/staff/staff-lock.test.tsx > "$OUT/$bras-$i.log" 2>&1
    local code=$?
    local resume; resume="$(sed 's/\x1b\[[0-9;]*m//g' "$OUT/$bras-$i.log" | grep -E '^ +(Tests|Duration) ' | tr -s ' ' | cut -c1-60 | tr '\n' ' ')"
    local noms; noms="$(sed 's/\x1b\[[0-9;]*m//g' "$OUT/$bras-$i.log" | grep -E '^ FAIL ' | sed -E 's/.*> //' | cut -c1-70 | sort -u | tr '\n' '|')"
    echo "$bras $i : code $code · $resume ${noms:+· échec : $noms}" >> "$OUT/_index.txt"
  done
  echo "== $bras : $(grep -c "^$bras [0-9]* : code 0 " "$OUT/_index.txt") passes vertes, $(grep "^$bras [0-9]* : code " "$OUT/_index.txt" | grep -vc ' : code 0 ') rouges (sur $N)" | tee -a "$OUT/_index.txt"
}
avant() { git checkout -q "$DEPART" -- $DOSSIERS; echo "-- arbre remis à $(echo $DEPART | cut -c1-7) pour $DOSSIERS : $(git status --porcelain | wc -l) ligne(s) modifiée(s)" >> "$OUT/_index.txt"; }
apres() { git checkout -q HEAD -- $DOSSIERS; echo "-- arbre restauré : $(git status --porcelain | wc -l) ligne(s) (attendu 0)" >> "$OUT/_index.txt"; }
trap 'git checkout -q HEAD -- apps/pro/src packages/i18n/messages; rm -f "$OUT/stop"' EXIT
passes lot-repos
avant; passes avant-repos; apres
rm -f "$OUT/stop"
powershell -NoProfile -ExecutionPolicy Bypass -File "$SC/charge.ps1" -Fils "$FILS" -DureeSecondes 3600 -Stop "$OUT/stop" > "$OUT/charge.log" 2>&1 &
CHARGE=$!
until grep -q "charge posee\|ABANDON" "$OUT/charge.log" 2>/dev/null; do sleep 1; done
grep -q "charge posee" "$OUT/charge.log" || { echo "ABANDON : la charge n'est pas posée" >> "$OUT/_index.txt"; exit 2; }
echo "-- $(cat "$OUT/charge.log")" >> "$OUT/_index.txt"
passes lot-charge
avant; passes avant-charge; apres
touch "$OUT/stop"; wait "$CHARGE"
echo "-- $(tail -1 "$OUT/charge.log")" >> "$OUT/_index.txt"
echo "FIN $(date -Iseconds) · porcelain $(git status --porcelain | wc -l)" | tee -a "$OUT/_index.txt"
