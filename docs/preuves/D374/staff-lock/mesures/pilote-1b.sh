# D360 — pièce « D374 pilote de la mesure 1b (piece, jamais instrument) » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 2 occurrence(s) remplacée(s) sur 41 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 3515 octets, sha256 c1e3e92fbdc4c36de41fe533d29ac48e89bea6cad211e031239f9d58c1c46131.
⛔ PIÈCE MASQUÉE — D374 pilote de la mesure 1b (piece, jamais instrument). La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 2728 octets, sha256 37cb5e4f72b3372e1f5eba3b7a5cd165c5a1d1a62bf347ede3afb7a902c4a1f9. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# 1b : temps de collecte et d'import de staff-lock (suite Pro seule, 3 + 3 alternees), puis staff-lock SEUL sous charge CPU (12 boucles occupees), 3 visites alternees x 4 repetitions. Hors depot.
OUT="$1"; mkdir -p "$OUT"
cd /c/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 2
A=31c8c3d08ef43e9d87716ecfb711e57960ec1800
B=66e07f210a86dc6f1366c7102360de7a67bb9c00
WS=C:/Users/<utilisateur masqué>/AppData/Local/Temp/claude/s/662455215484/scratchpad/stafflock
etat() { powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'; }
bascule() {
  [ -n "$(git status --porcelain --untracked-files=no)" ] && { echo "ARRET: fichier suivi modifie" >> "$OUT/_index.txt"; exit 3; }
  git checkout --detach "$1" > /dev/null 2>&1 || { echo "ARRET checkout" >> "$OUT/_index.txt"; exit 4; }
  pnpm --filter @zwadj/types run build > /dev/null 2>&1 || { echo "ARRET build types" >> "$OUT/_index.txt"; exit 5; }
}
echo "=== PARTIE A : suite Pro seule, temps par fichier — $(date '+%d/%m/%Y %H:%M:%S')" >> "$OUT/_index.txt"
n=0
for r in 1 2 3; do for SHA in $A $B; do
  n=$((n+1)); bascule $SHA
  echo "A$n $(git rev-parse --short HEAD) depart $(etat)" >> "$OUT/_index.txt"
  ( cd apps/pro && ZW_SHA=$SHA ZW_TEMPS_SORTIE="$WS/temps-suite.jsonl" pnpm exec vitest run --reporter=default --reporter=./node_modules/zw-reporter-temps.mjs > "$OUT/A$n-$(git rev-parse --short HEAD).txt" 2>&1; echo "A$n code $?" >> "$OUT/_index.txt" )
done; done
echo "=== PARTIE B : staff-lock SEUL sous charge CPU — $(date '+%d/%m/%Y %H:%M:%S')" >> "$OUT/_index.txt"
n=0
for r in 1 2 3; do for SHA in $A $B; do
  n=$((n+1)); bascule $SHA
  for rep in 1 2 3 4; do
    pids=""
    for k in $(seq 1 12); do node -e "const t=Date.now();while(Date.now()-t<90000){}" & pids="$pids $!"; done
    sleep 2
    ( cd apps/pro && pnpm exec vitest run src/staff/staff-lock.test.tsx --reporter=default > "$OUT/B$n-$rep-$(git rev-parse --short HEAD).txt" 2>&1; echo "B$n.$rep $(git rev-parse --short HEAD) code $? — $(etat)" >> "$OUT/_index.txt" )
    kill $pids 2>/dev/null; sleep 1
  done
done; done
git checkout main > /dev/null 2>&1; pnpm --filter @zwadj/types run build > /dev/null 2>&1
echo "retour: HEAD $(git rev-parse HEAD) branche $(git branch --show-current) arbre suivi [$(git status --porcelain --untracked-files=no | tr '\n' ';')] — $(etat)" >> "$OUT/_index.txt"
touch "$OUT/FIN"
