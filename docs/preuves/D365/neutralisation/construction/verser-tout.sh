#!/usr/bin/env bash
# D365 — verse les journaux des campagnes et des portes (MASQUÉS par docs/preuves/D361/outils/verser-pieces.py rejoué tel quel : jetons puis nom d'utilisateur, relus) et copie tels quels les scripts qui ne portent pas le
# nom d'utilisateur (contrôlé). Usage, depuis la RACINE : bash verser-tout.sh <dossier de travail hors dépôt> [--liste]. Avec --liste : n'écrit rien, imprime les chemins qui SERAIENT écrits (pour l'extension de la table).
# Pièce (D291). Adapté de docs/preuves/D364/neutralisation/construction/verser-tout.sh.
W="$1"; LISTE="$2"; D=docs/preuves/D365; N=$D/neutralisation; V="python -I -X utf8 docs/preuves/D361/outils/verser-pieces.py"
[ -f pnpm-workspace.yaml ] || { echo "ARRÊT : à lancer depuis la racine"; exit 1; }
nb=0
v() {
  [ -f "$1" ] || { echo "ARRÊT : brut absent $1"; exit 1; }
  nb=$((nb+1))
  if [ "$LISTE" = "--liste" ]; then echo "$2"; return; fi
  $V "$1" "$2" "D365 — $3" > /dev/null || { echo "ÉCHEC $2"; exit 1; }
}
v "$W/campagnes-2/r67-int-e2e.log" "$N/campagne-r67.txt" "campagne neutralize-r67.py --int --e2e"
for f in .neutralisation-journaux/r67/*.log; do v "$f" "$N/r67-journaux/$(basename "$f")" "journal $(basename "$f") de neutralize-r67.py"; done
v "$W/campagnes/_index.txt" "$N/campagnes-arret-batterie.txt" "premier lancement des campagnes, arrêté avant toute mesure : poste sur batterie (18:00:55)"
v "$W/campagnes-2/_index.txt" "$N/touchees/_index.txt" "index des campagnes (r67, lanceur, r65 arrêtée)"
v "$W/campagnes-2/lanceur.log" "$N/touchees/lanceur.log" "lancer-touchees.py (six campagnes concernées sur 81 ; available-on-api, rang23, s11a, solid-s5b par le lanceur)"
for f in "$W"/campagnes-2/lanceur/*.log; do v "$f" "$N/touchees/lanceur/$(basename "$f")" "lanceur, $(basename "$f")"; done
v "$W/campagnes-2/r65-e2e.log" "$N/touchees/r65-e2e-arret.log" "campagne r65 arrêtée AVANT toute mesure par son contrôle de périmètre"
v "$W/campagnes-3/_index.txt" "$N/touchees/_index-reprise-r65.txt" "index de la reprise de r65 (contrôle borné, 0ac478f)"
v "$W/campagnes-3/r65-e2e.log" "$N/touchees/r65-e2e.log" "campagne neutralize-r65.py --e2e, rejouée EN ENTIER"
v "$W/campagnes-2/empreintes-harnais-avant.txt" "$N/empreintes-harnais-avant-campagnes.txt" "empreintes des harnais avant les campagnes"
v "$W/campagnes-2/empreintes-harnais-apres.txt" "$N/empreintes-harnais-apres-campagnes.txt" "empreintes des harnais après les campagnes"
for f in "$W"/campagnes-3/empreintes-harnais-avant-reprise-*.txt; do v "$f" "$N/empreintes-harnais-avant-reprise.txt" "empreintes des harnais avant la reprise de r65"; done
for f in "$W"/campagnes-3/empreintes-harnais-apres-reprise-*.txt; do v "$f" "$N/empreintes-harnais-apres-reprise.txt" "empreintes des harnais après la reprise de r65"; done
v "$W/controles-perimetre.log" "$N/controles-perimetre.txt" "les contrôles de périmètre de r61 à r64, r66 et r67 joués seuls sur 0ac478f"
for f in "$W"/portes/*; do v "$f" "$D/portes/$(basename "$f")" "porte $(basename "$f")"; done
nom="$USERNAME"
copier() {
  local src="$1" dst="$2"
  [ -f "$src" ] || { echo "ARRÊT : $src absent"; exit 1; }
  nb=$((nb+1))
  if [ "$LISTE" = "--liste" ]; then echo "$dst"; return; fi
  n=$(grep -ci -- "$nom" "$src"); [ "$n" = "0" ] || { echo "ARRÊT : $src porte le nom d'utilisateur ($n)"; exit 1; }
  mkdir -p "$(dirname "$dst")"; cp "$src" "$dst"
}
for s in jouer-campagnes.sh jouer-portes.sh verser-tout.sh controles-perimetre.py passe-d277.py; do copier "$W/$s" "$N/construction/$s"; done
echo "versés ou copiés : $nb fichier(s)" >&2
