# D360 — pièce « D374 pilote du rejeu sous charge (piece, jamais instrument) » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 1 occurrence(s) remplacée(s) sur 33 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 2277 octets, sha256 8578fe93b1d94158a35f8e8f7915dfdc34496ff61dadd064ff1078f8ceabbe26.
⛔ PIÈCE MASQUÉE — D374 pilote du rejeu sous charge (piece, jamais instrument). La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 1485 octets, sha256 f67f7d9e06c0819159820419f0944309bc09560c085a21ce1c5edde24e57d4ea. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# Apres la modification : staff-lock.test.tsx modifie, SEUL, sous charge CPU (12 boucles), N repetitions ; sur main (66e07f2 + modification) puis sur 31c8c3d avec le MEME fichier de test. Hors depot.
OUT="$1"; N="$2"; mkdir -p "$OUT"
cd /c/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 2
F=apps/pro/src/staff/staff-lock.test.tsx
cp $F "$OUT/staff-lock.modifie.tsx"
charge() { # $1 = etiquette ; $2 = repetitions
  for rep in $(seq 1 $2); do
    pids=""; for k in $(seq 1 12); do node -e "const t=Date.now();while(Date.now()-t<90000){}" & pids="$pids $!"; done; sleep 2
    ( cd apps/pro && pnpm exec vitest run src/staff/staff-lock.test.tsx --reporter=default > "$OUT/$1-$rep.txt" 2>&1 )
    kill $pids 2>/dev/null; sleep 1
  done
}
echo "== main + modification, sous charge, $N rep — $(date +%H:%M:%S)" >> "$OUT/_index.txt"
charge main $N
echo "== 31c8c3d + le MEME fichier de test, sous charge, $N rep — $(date +%H:%M:%S)" >> "$OUT/_index.txt"
git stash push -q -- $F || exit 3
git checkout --detach 31c8c3d08ef43e9d87716ecfb711e57960ec1800 > /dev/null 2>&1 || exit 4
cp "$OUT/staff-lock.modifie.tsx" $F
pnpm --filter @zwadj/types run build > /dev/null 2>&1
charge pre $N
git checkout -- $F
git checkout main > /dev/null 2>&1
pnpm --filter @zwadj/types run build > /dev/null 2>&1
git stash pop -q
echo "retour: HEAD $(git rev-parse --short HEAD) $(git branch --show-current) | statut: [$(git status --short | tr '\n' ';')]" >> "$OUT/_index.txt"
touch "$OUT/FIN"
