#!/usr/bin/env bash
# D362 — verse les journaux des campagnes, de l'enquête et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les
# scripts qui ne portent pas le nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout.sh <dossier de travail hors dépôt>. Pièce (D291).
W="$1"; D=docs/preuves/D362; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
nb=0
v() { [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }; $V "$1" "$2" "D362 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }; nb=$((nb+1)); }
N=$D/neutralisation
v "$W/campagnes2/r64-e2e.log" "$N/campagne-r64.txt" "campagne neutralize-r64.py --e2e"
for f in .neutralisation-journaux/r64/*.log; do v "$f" "$N/r64-journaux/$(basename "$f")" "journal $(basename "$f") de neutralize-r64.py"; done
v "$W/campagnes2/_index.txt" "$N/touchees/_index.txt" "index des campagnes"
v "$W/campagnes/_index.txt" "$N/touchees/premiere-passe-arretee-index.txt" "index de la première passe, arrêtée au pré-vol (limite de temps posée par erreur)"
v "$W/campagnes2/lanceur.log" "$N/touchees/lanceur.log" "lancer-touchees.py (quatorze campagnes)"
for f in "$W"/campagnes2/lanceur/*.log; do v "$f" "$N/touchees/lanceur/$(basename "$f")" "lanceur, $(basename "$f")"; done
for n in r61-e2e r62-e2e r63-e2e r26-e2e r49-e2e pub1-e2e adm2-int-e2e r33-int r39-int r41-int r42-int r43-int r58-int; do v "$W/campagnes2/$n.log" "$N/touchees/$n.log" "campagne $n"; done
v "$W/campagnes-r62-rejeu/_index.txt" "$N/touchees/r62-rejeu-index.txt" "index du rejeu de r62"
v "$W/campagnes-r62-rejeu/r62-e2e.log" "$N/touchees/r62-e2e-rejeu.log" "rejeu de neutralize-r62.py --e2e"
v "$W/campagnes2/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant-campagnes.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes2/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres-campagnes.txt" "empreintes des harnais après les campagnes"
for f in "$W"/campagnes-r62-rejeu/empreintes-harnais-apres-reprise-*.txt; do v "$f" "$N/empreintes-harnais-apres-rejeu-r62.txt" "empreintes des harnais après le rejeu de r62"; done
v "$W/enquete/_index.txt" "$D/construction/enquete-index.txt" "enquête staff-lock : les 80 passes, une ligne chacune"
v "$W/enquete/charge.log" "$D/construction/enquete-charge.txt" "enquête staff-lock : la charge"
for f in lot-charge-5 avant-charge-8 avant-charge-18 avant-charge-19; do v "$W/enquete/$f.log" "$D/construction/enquete-rouge-$f.txt" "enquête staff-lock : la passe rouge $f"; done
for f in _index.txt FIN typecheck.txt lint.txt test.txt build.txt test-int.txt test-e2e.txt etat-machine-pendant.txt test-e2e-passe-2.txt test-e2e-passe-2-etat.txt; do v "$W/portes/$f" "$D/portes/$f" "porte $f"; done
nom="$USERNAME"
copier() {
  local src="$W/$1" dst="$2"
  [ -f "$src" ] || { echo "ARRÊT : $1 absent"; exit 1; }
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $1 porte le nom d'utilisateur ($n)"; exit 1; }
  mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"; nb=$((nb+1))
}
for f in jouer-campagnes.sh verser-tout.sh passe-d277.py; do copier "$f" "$N/construction/$f"; done
for f in enquete-lock.sh charge.ps1 enquete-lecture.md; do copier "$f" "$D/construction/$f"; done
echo "versés ou copiés : $nb fichier(s)"
