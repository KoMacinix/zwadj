#!/usr/bin/env bash
# D361 — verse les journaux des campagnes et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne portent pas le nom d'utilisateur
# (contrôlé). Usage, depuis la RACINE : bash verser-tout.sh <dossier de travail hors dépôt>. Pièce (D291).
W="$1"; D=docs/preuves/D361; V="python -I -X utf8 $D/outils/verser-pieces.py"
v() { $V "$1" "$2" "D361 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }; echo "versé $2"; }
v "$W/campagnes/r63-e2e.log" "$D/neutralisation/campagne-r63.txt" "campagne neutralize-r63.py --e2e"
for f in .neutralisation-journaux/r63/*.log; do v "$f" "$D/neutralisation/r63-journaux/$(basename "$f")" "journal $(basename "$f") de neutralize-r63.py"; done
v "$W/campagnes/_index.txt" "$D/neutralisation/touchees/_index.txt" "index des campagnes"
v "$W/campagnes/lanceur.log" "$D/neutralisation/touchees/lanceur.log" "lancer-touchees.py (r32, r38)"
for f in "$W"/campagnes/lanceur/*.log; do v "$f" "$D/neutralisation/touchees/lanceur/$(basename "$f")" "lanceur, $(basename "$f")"; done
for n in r61-e2e r62-e2e adm2-int-e2e r33-int r39-int r58-int; do v "$W/campagnes/$n.log" "$D/neutralisation/touchees/$n.log" "campagne $n"; done
v "$W/campagnes-r61-rejeu/_index.txt" "$D/neutralisation/touchees/r61-rejeu-index.txt" "index du rejeu de r61"
v "$W/campagnes-r61-rejeu/r61-e2e-rejeu.log" "$D/neutralisation/touchees/r61-e2e-rejeu.log" "rejeu de neutralize-r61.py --e2e"
v "$W/campagnes/empreintes-harnais-avant.txt" "$D/neutralisation/empreintes-harnais-avant-campagnes.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes/empreintes-harnais-apres.txt" "$D/neutralisation/empreintes-harnais-apres-campagnes.txt" "empreintes des harnais après les campagnes"
v "$W/campagnes-r61-rejeu/empreintes-harnais-apres.txt" "$D/neutralisation/empreintes-harnais-apres-rejeu-r61.txt" "empreintes des harnais après le rejeu de r61"
v "$W/neutralisation/decouverte-e2e.txt" "$D/neutralisation/construction/decouverte-e2e.txt" "découverte --e2e de neutralize-r63.py (pré-vol rouge)"
v "$W/prevol-e2e-r63-premiere.log" "$D/neutralisation/construction/prevol-e2e-r63-premiere.log" "pré-vol rouge de la découverte --e2e (E-1)"
v "$W/trace-e1-premiere-lecture.txt" "$D/neutralisation/construction/trace-e1-premiere-lecture.txt" "lecture de la trace du pré-vol rouge"
for f in _index.txt FIN typecheck.txt lint.txt test.txt build.txt test-int.txt test-e2e.txt etat-machine-pendant.txt test-e2e-passe-2.txt test-e2e-passe-2-etat.txt; do v "$W/portes/$f" "$D/portes/$f" "porte $f"; done
nom="$USERNAME"
for f in jouer-campagnes.sh jouer-r61-rejeu.sh passe-d277.py tenir-eveille.ps1 verser-tout.sh; do
  src="$W/$f"; dst="$D/neutralisation/construction/$f"
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $f porte le nom d'utilisateur ($n)"; exit 1; }
  cp "$src" "$dst"; echo "copié tel quel $dst (nom d'utilisateur : 0)"
done
