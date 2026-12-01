#!/usr/bin/env bash
# D363 — verse les journaux des campagnes et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne portent pas le
# nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout.sh <dossier de travail hors dépôt>. Pièce (D291). Adapté de docs/preuves/D362/neutralisation/construction/verser-tout.sh.
W="$1"; D=docs/preuves/D363; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
nb=0
v() { [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }; $V "$1" "$2" "D363 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }; nb=$((nb+1)); }
N=$D/neutralisation
v "$W/campagnes/r65-e2e.log" "$N/campagne-r65.txt" "campagne neutralize-r65.py --e2e"
for f in .neutralisation-journaux/r65/*.log; do v "$f" "$N/r65-journaux/$(basename "$f")" "journal $(basename "$f") de neutralize-r65.py"; done
v "$W/campagnes/_index.txt" "$N/touchees/_index.txt" "index des campagnes"
v "$W/campagnes/lanceur.log" "$N/touchees/lanceur.log" "lancer-touchees.py (dix campagnes concernées, r38 par le lanceur)"
for f in "$W"/campagnes/lanceur/*.log; do v "$f" "$N/touchees/lanceur/$(basename "$f")" "lanceur, $(basename "$f")"; done
for n in r61-e2e r62-e2e r63-e2e r64-e2e adm2-int-e2e r33-int r39-int r58-int; do v "$W/campagnes/$n.log" "$N/touchees/$n.log" "campagne $n"; done
v "$W/campagnes/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant-campagnes.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres-campagnes.txt" "empreintes des harnais après les campagnes"
for f in _index.txt FIN ARRET typecheck.txt lint.txt test.txt build.txt test-int.txt test-e2e.txt etat-machine-pendant.txt test-e2e-passe-2.txt test-e2e-passe-2-etat.txt test-e2e-passe-3.txt test-e2e-passe-3-etat.txt test-e2e-passe-4.txt test-e2e-passe-4-etat.txt; do v "$W/portes/$f" "$D/portes/$f" "porte $f"; done
nom="$USERNAME"
copier() {
  local src="$1" dst="$2"
  [ -f "$src" ] || { echo "ARRÊT : $src absent"; exit 1; }
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $src porte le nom d'utilisateur ($n)"; exit 1; }
  mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"; nb=$((nb+1))
}
copier "$W/jouer-campagnes.sh" "$N/construction/jouer-campagnes.sh"
copier "$W/verser-tout.sh" "$N/construction/verser-tout.sh"
echo "versés ou copiés : $nb fichier(s)"
