# D360 — pièce « D374 pilote des cinq portes (piece, jamais instrument) » : le NOM D'UTILISATEUR du poste est masqué par `<utilisateur masqué>` (consigne du rang 62, 1 c) ; 1 occurrence(s) remplacée(s) sur 28 ligne(s) parcourue(s) ; brut gardé HORS dépôt, 2916 octets, sha256 69a8e0306e6ab4d718e82315140fdbfda1a2d9c2a775a78a37985e3478550baa.
⛔ PIÈCE MASQUÉE — D374 pilote des cinq portes (piece, jamais instrument). La sortie brute porte 0 occurrence(s) de 0 suite(s) DISTINCTE(S) de 43 caractères base64url mêlant minuscules, majuscules et chiffres : des jetons d'une base jetable
(`zwadj_e2e`, recréée à chaque lancement) mais de la forme exacte de jetons réels, remplacés ci-dessous par `<jeton masqué #N (43 car.)>` (la même suite reçoit le même numéro). Le reste est la sortie telle quelle.
BRUT (gardé HORS dépôt) : 2129 octets, sha256 694a9b1ac840ec484285166c71ea6dfb25f646b1fb096a2453294c2e3a8d562f. Procédure : `masquer-jetons.py` (archivée à côté, jamais promue en instrument, D291).
Après masquage : 0 suite(s) de forme jeton restante(s) (attendu 0).
═══ DÉBUT DE LA SORTIE ═══
#!/usr/bin/env bash
# Cinq portes test completes, de suite, au repos, sur le commit final. Arret au premier rouge de staff-lock ou d'un test inconnu ; un rouge connu (garde console d'account-settings-*) est note et ne compte pas. Hors depot.
OUT="$1"; mkdir -p "$OUT"
cd /c/Users/<utilisateur masqué>/Desktop/MyProjct/Zwadj || exit 2
etat() { powershell.exe -NoProfile -Command '$b=(Get-CimInstance Win32_Battery).BatteryStatus; $o=Get-CimInstance Win32_OperatingSystem; "{0} | {1} | RAM libre {2:N0} Mo | chrome {3} | headless_shell {4} | node {5}" -f (Get-Date -Format "HH:mm:ss"), $(if($b -eq 2){"SECTEUR"}else{"BATTERIE"}), ($o.FreePhysicalMemory/1024), @(Get-Process chrome -EA 0).Count, @(Get-Process headless_shell -EA 0).Count, @(Get-Process node -EA 0).Count' | tr -d '\r'; }
echo "HEAD $(git rev-parse HEAD) | arbre [$(git status --porcelain | tr '\n' ';')] | $(etat)" >> "$OUT/_index.txt"
vertes=0; n=0
while [ $vertes -lt 5 ] && [ $n -lt 9 ]; do
  n=$((n+1)); P=$(printf "%02d" $n)
  echo "=== passe $P départ $(etat)" >> "$OUT/_index.txt"
  t0=$(date +%s); pnpm test > "$OUT/passe-$P-test.txt" 2>&1; code=$?; t1=$(date +%s)
  echo "    code $code durée $((t1-t0)) s fin $(etat)" >> "$OUT/_index.txt"
  if [ $code -eq 0 ]; then vertes=$((vertes+1)); echo "    VERTE ($vertes sur 5)" >> "$OUT/_index.txt"; continue; fi
  fich=$(sed 's/\x1b\[[0-9;]*m//g' "$OUT/passe-$P-test.txt" | grep -E "^ FAIL " | sed -E 's/^ FAIL +([^ ]+).*/\1/' | sort -u | tr '\n' ' ')
  echo "    ROUGE : fichiers [$fich]" >> "$OUT/_index.txt"
  if echo "$fich" | grep -q "staff-lock"; then echo "ARRET: staff-lock rouge" >> "$OUT/_index.txt"; exit 3; fi
  autres=$(echo "$fich" | tr ' ' '\n' | grep -v '^$' | grep -vE 'account-settings-(page|view)\.test\.tsx' | wc -l)
  if [ "$autres" -ne 0 ] || ! sed 's/\x1b\[[0-9;]*m//g' "$OUT/passe-$P-test.txt" | grep -q "avertissement(s) de console"; then echo "ARRET: rouge d'un test inconnu" >> "$OUT/_index.txt"; exit 4; fi
  echo "    rouge CONNU (garde console d'account-settings) : noté, ne compte pas" >> "$OUT/_index.txt"
done
echo "bilan: $vertes vertes en $n passes" >> "$OUT/_index.txt"
touch "$OUT/FIN"
