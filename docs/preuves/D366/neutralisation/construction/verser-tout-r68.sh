#!/usr/bin/env bash
# D366 — verse les journaux des campagnes d'après le code et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne
# portent pas le nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout-r68.sh <dossier de travail hors dépôt> [--liste]. Avec --liste : n'écrit rien, imprime les chemins qui SERAIENT écrits (pour l'extension).
# Pièce (D291). Adapté de docs/preuves/D365/neutralisation/construction/verser-tout.sh.
W="$1"; LISTE="$2"; D=docs/preuves/D366; N=$D/neutralisation; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
[ -f pnpm-workspace.yaml ] || { echo "ARRÊT : à lancer depuis la racine"; exit 1; }
nb=0
v() {
  [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }
  nb=$((nb+1))
  if [ "$LISTE" = "--liste" ]; then echo "$2"; return; fi
  $V "$1" "$2" "D366 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }
}
v "$W/campagnes-r68/_index.txt" "$N/_index.txt" "index des campagnes d'après le code (r68 arrêtée, r67, lanceur)"
v "$W/campagnes-r68/r67-int-e2e.log" "$N/r67-int-e2e.txt" "campagne neutralize-r67.py --int --e2e, rejouée EN ENTIER"
v "$W/campagnes-r68/lanceur.log" "$N/lanceur.txt" "lancer-touchees.py (cinq campagnes concernées sur 82 ; rang23, s9, solid-s5b par le lanceur)"
for f in "$W"/campagnes-r68/lanceur/*.log; do b=$(basename "$f" .py.log); v "$f" "$N/lanceur/$b.txt" "lanceur, $b"; done
v "$W/campagnes-r68/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes-r68/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres.txt" "empreintes des harnais après les campagnes"
v "$W/campagnes-r68-2/_index.txt" "$N/_index-reprise-r68.txt" "index de la reprise de r68 (harnais corrigé, ac6e1db)"
v "$W/campagnes-r68-2/r68-int-e2e.log" "$N/r68-int-e2e.txt" "campagne neutralize-r68.py --int --e2e, rejouée EN ENTIER"
for f in "$W"/campagnes-r68-2/empreintes-harnais-avant-reprise-*.txt; do v "$f" "$N/empreintes-harnais-avant-reprise.txt" "empreintes des harnais avant la reprise de r68"; done
for f in "$W"/campagnes-r68-2/empreintes-harnais-apres-reprise-*.txt; do v "$f" "$N/empreintes-harnais-apres-reprise.txt" "empreintes des harnais après la reprise de r68"; done
for f in "$W"/r68-journaux/*.log; do v "$f" "$N/r68-journaux/$(basename "$f" .log).txt" "journal $(basename "$f") de neutralize-r68.py (campagne rejouée)"; done
for f in _index.txt typecheck.txt lint.txt test.txt build.txt test-int.txt test-e2e.txt etat-machine-pendant.txt FIN; do d="$f"; [ "$f" = FIN ] && d=FIN.txt; v "$W/portes/passe-1/$f" "$D/portes/$d" "porte, $d"; done
v "$W/portes/_index-seconde.txt" "$D/portes/_index-seconde.txt" "seconde passe e2e, index"
v "$W/portes/test-e2e-seconde.txt" "$D/portes/test-e2e-seconde.txt" "seconde passe e2e"
v "$W/portes/etat-machine-seconde.txt" "$D/portes/etat-machine-seconde.txt" "seconde passe e2e, état machine"
nom="$USERNAME"
copier() {
  local src="$1" dst="$2"
  [ -f "$src" ] || { echo "ARRÊT : $src absent"; exit 1; }
  nb=$((nb+1))
  if [ "$LISTE" = "--liste" ]; then echo "$dst"; return; fi
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $src porte le nom d'utilisateur ($n)"; exit 1; }
  mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"
}
for s in jouer-portes-r68.sh verser-tout-r68.sh; do copier "$W/drafts/$s" "$N/construction/$s"; done
echo "versés ou copiés : $nb fichier(s)" >&2
