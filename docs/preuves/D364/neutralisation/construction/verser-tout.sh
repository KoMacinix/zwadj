#!/usr/bin/env bash
# D364 — verse les journaux des campagnes et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne portent pas le
# nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout.sh <dossier de travail hors dépôt>. Pièce (D291). Adapté de docs/preuves/D363/neutralisation/construction/verser-tout.sh.
W="$1"; D=docs/preuves/D364; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
nb=0
v() { [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }; $V "$1" "$2" "D364 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }; nb=$((nb+1)); }
N=$D/neutralisation
v "$W/campagnes/r66-e2e.log" "$N/campagne-r66.txt" "campagne neutralize-r66.py --e2e"
for f in .neutralisation-journaux/r66/*.log; do v "$f" "$N/r66-journaux/$(basename "$f")" "journal $(basename "$f") de neutralize-r66.py"; done
v "$W/campagnes/_index.txt" "$N/touchees/_index.txt" "index des campagnes"
v "$W/campagnes/lanceur.log" "$N/touchees/lanceur.log" "lancer-touchees.py (quinze campagnes concernées, act-plafonds, horloge, r32 et r38 par le lanceur)"
for f in "$W"/campagnes/lanceur/*.log; do v "$f" "$N/touchees/lanceur/$(basename "$f")" "lanceur, $(basename "$f")"; done
for n in r49-e2e r61-e2e r62-e2e r63-e2e r64-e2e r65-e2e adm2-int-e2e r33-int r39-int r58-int; do v "$W/campagnes/$n.log" "$N/touchees/$n.log" "campagne $n"; done
v "$W/campagnes/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant-campagnes.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres-campagnes.txt" "empreintes des harnais après les campagnes"
for f in "$W"/portes/*; do v "$f" "$D/portes/$(basename "$f")" "porte $(basename "$f")"; done
nom="$USERNAME"
copier() {
  local src="$1" dst="$2"
  [ -f "$src" ] || { echo "ARRÊT : $src absent"; exit 1; }
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $src porte le nom d'utilisateur ($n)"; exit 1; }
  mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"; nb=$((nb+1))
}
copier "$W/jouer-campagnes.sh" "$N/construction/jouer-campagnes.sh"
v "$W/jouer-portes.sh" "$N/construction/jouer-portes.sh.txt" "le script qui a joué les six portes puis la seconde passe e2e (masqué : il porte le chemin du poste)"
copier "$W/verser-tout.sh" "$N/construction/verser-tout.sh"
echo "versés ou copiés : $nb fichier(s)"
