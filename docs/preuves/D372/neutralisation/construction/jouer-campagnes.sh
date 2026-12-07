# D360 — pièce « campagnes touchées » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 2 occurrence(s) remplacée(s) sur 32 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 2039 octets, sha256 f0dc870f06d125fc542b9e93e467d3f1d5155e9ad80a5537ff9e473bfb7f5e52.
⛔ PIÈCE MASQUÉE — campagnes touchées. La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 1287 octets, sha256 9767edc902bad7e7306a486393d54b3f746439caae0fcb0855bb6e06c5c86cd8. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# D372 — joue en série les campagnes touchées, sur le même arbre que les portes.
cd C:/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 9
D=C:/Users/<utilisateur masqué>/AppData/Local/Temp/claude/s/101718303171/scratchpad/touchees
sha256sum neutralisation/*.py > $D/empreintes-avant.txt
git rev-parse HEAD > $D/sha.txt
git status --short > $D/arbre-avant.txt
: > $D/bilan.txt
jouer() {
  nom=$1; shift
  bat=$(powershell -NoProfile -Command "(Get-CimInstance Win32_Battery).BatteryStatus")
  if [ "$(echo $bat | tr -d '\r ')" != "2" ]; then echo "$nom : ARRÊT, pas sur secteur ($bat)" >> $D/bilan.txt; exit 3; fi
  debut=$(date +%T)
  python3 neutralisation/neutralize-$nom.py "$@" > $D/$nom.log 2>&1
  code=$?
  resume=$(sed 's/\x1b\[[0-9;]*m//g' $D/$nom.log | grep -E "garde\(s\) (mordue|neutralisée)" | tail -1)
  echo "$nom $* : code $code · $debut → $(date +%T) · $resume" >> $D/bilan.txt
}
jouer adm1 --int
jouer adm2 --int --e2e
jouer r29
jouer r58 --int
sha256sum neutralisation/*.py > $D/empreintes-apres.txt
git status --short > $D/arbre-apres.txt
if cmp -s $D/empreintes-avant.txt $D/empreintes-apres.txt; then echo "empreintes des harnais : IDENTIQUES" >> $D/bilan.txt; else echo "empreintes des harnais : DIFFÉRENTES" >> $D/bilan.txt; fi
echo FIN >> $D/bilan.txt
