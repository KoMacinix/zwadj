#!/usr/bin/env bash
# D368 — verse les journaux des campagnes d'après le code et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne
# portent pas le nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout-r70.sh <dossier de travail hors dépôt> [--liste]. Avec --liste : n'écrit rien, imprime les chemins qui SERAIENT écrits (pour l'extension).
# Pièce (D291). Adapté de docs/preuves/D367/neutralisation/construction/verser-tout-r69.sh.
W="$1"; LISTE="$2"; D=docs/preuves/D368; N=$D/neutralisation; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
[ -f pnpm-workspace.yaml ] || { echo "ARRÊT : à lancer depuis la racine"; exit 1; }
nb=0
v() {
  [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }
  nb=$((nb+1))
  if [ "$LISTE" = "--liste" ]; then echo "$2"; return; fi
  $V "$1" "$2" "D368 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }
}
v "$W/campagnes-r70/_index.txt" "$N/_index.txt" "index des campagnes d'après le code"
for c in r70-e2e r69-e2e r63-e2e r64-e2e r61-e2e r62-e2e r65-e2e r66-e2e r67-e2e r26-e2e adm2-e2e r33-int r38 r39-int r42-int r58-int designation; do v "$W/campagnes-r70/$c.log" "$N/$c.txt" "campagne $c"; done
v "$W/campagnes-r70/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes-r70/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres.txt" "empreintes des harnais après les campagnes"
for f in .neutralisation-journaux/r70/*.log; do v "$f" "$N/r70-journaux/$(basename "$f" .log).txt" "journal $(basename "$f") de neutralize-r70.py"; done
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
for s in jouer-portes-r70.sh verser-tout-r70.sh; do copier "$W/drafts/$s" "$N/construction/$s"; done
echo "versés ou copiés : $nb fichier(s)" >&2
