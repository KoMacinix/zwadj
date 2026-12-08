# D360 — pièce « D374 pilote de la mesure de frequence (piece, jamais instrument) » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 1 occurrence(s) remplacée(s) sur 39 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 3017 octets, sha256 5dbcb0aad6c5faf9f485b2afa5604a2c91799d69c6545fbeaed9ec4b3352aa7b.
⛔ PIÈCE MASQUÉE — D374 pilote de la mesure de frequence (piece, jamais instrument). La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 2220 octets, sha256 6f799ca44512f70fb53f1e0289daebec9c1d972f2984a430f90b4d3205d41233. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# Mesure de frequence de la porte test : alternance 31c8c3d / 66e07f2, dix passes. Sorties hors depot.
OUT="$1"; mkdir -p "$OUT"
cd /c/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 2
A=31c8c3d08ef43e9d87716ecfb711e57960ec1800
B=66e07f210a86dc6f1366c7102360de7a67bb9c00
etat() {
  powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'
}
for i in 1 2 3 4 5 6 7 8 9 10; do
  if [ $((i % 2)) -eq 1 ]; then SHA=$A; else SHA=$B; fi
  P=$(printf "%02d" $i)
  {
    echo "=== passe $P — $(date '+%d/%m/%Y %H:%M:%S') — cible $SHA"
    echo "etat avant bascule: $(etat)"
    if [ -n "$(git status --porcelain --untracked-files=no)" ]; then echo "ARRET: fichier suivi modifie"; exit 3; fi
  } >> "$OUT/_index.txt"
  git checkout --detach "$SHA" > "$OUT/passe-$P-checkout.txt" 2>&1 || { echo "ARRET checkout" >> "$OUT/_index.txt"; exit 4; }
  echo "HEAD apres bascule: $(git rev-parse HEAD)" >> "$OUT/_index.txt"
  pnpm build > "$OUT/passe-$P-build.txt" 2>&1; cb=$?
  echo "build: code $cb — fin $(date +%H:%M:%S)" >> "$OUT/_index.txt"
  [ $cb -ne 0 ] && { echo "ARRET build" >> "$OUT/_index.txt"; exit 5; }
  echo "etat au depart de la porte: $(etat)" >> "$OUT/_index.txt"
  t0=$(date +%s)
  pnpm test > "$OUT/passe-$P-test.txt" 2>&1; ct=$?
  t1=$(date +%s)
  echo "test: SHA $(git rev-parse --short HEAD) code $ct duree $((t1-t0)) s — fin $(date +%H:%M:%S) — $(etat)" >> "$OUT/_index.txt"
  echo "arbre suivi apres: [$(git status --porcelain --untracked-files=no | tr '\n' ';')]" >> "$OUT/_index.txt"
done
git checkout main > "$OUT/retour-checkout.txt" 2>&1
pnpm build > "$OUT/retour-build.txt" 2>&1
echo "retour: HEAD $(git rev-parse HEAD) branche $(git branch --show-current) build code $? arbre suivi [$(git status --porcelain --untracked-files=no | tr '\n' ';')] — $(etat)" >> "$OUT/_index.txt"
touch "$OUT/FIN"
