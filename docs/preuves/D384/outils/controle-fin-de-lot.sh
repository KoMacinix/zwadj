#!/usr/bin/env bash
# D384 - controle de fin de lot (D288, D328, D334 ; regle 1 d) de D382), depuis la racine :
#   bash docs/preuves/D384/outils/controle-fin-de-lot.sh [avant-clotures]
# Piece, jamais un instrument (D291) : adaptation de docs/preuves/D382/outils/controle-fin-de-lot.sh au rang 86 (NB-6).
# Chaque condition imprime le MESURE et l'ATTENDU (D290) ; le bilan COMPTE les conditions manquees.
# SHA local = SHA distant : releve APRES la poussee (a la main, au rapport).
# Argument `avant-clotures` : joue AVANT les ecritures d'autorite ; les conditions qui portent sur les .md d'autorite
# s'impriment « non encore ecrit » et ne comptent pas.
DEP=beab3e0
T=docs/preuves/D384/table-ouverture.md
RAPPORT=docs/preuves/D384/rapport-final.md
MODE="${1:-final}"
KO=0
ok() { if [ "$1" = "$2" ]; then echo "  ✓ $3 : $1 (attendu $2)"; else echo "  ✗ $3 : $1 (attendu $2)"; KO=$((KO+1)); fi; }
DEPF=$(git rev-parse $DEP)
LISTE=$(git rev-list --first-parent --reverse $DEPF..HEAD)
pos() { echo "$LISTE" | grep -n "^$1" | cut -d: -f1; }
premier_touchant() { for c in $LISTE; do git show --name-only --format= $c | grep -qxF "$1" && { echo $c; return; }; done; }
echo "D384 - controle de fin de lot ($MODE) · $(date '+%d/%m/%Y %H:%M:%S') · HEAD $(git rev-parse HEAD)"
echo "== les commits du lot (--first-parent) : $(echo "$LISTE" | wc -l | tr -d ' ')"
git log --first-parent --reverse --format='  %h %s' $DEPF..HEAD | cut -c1-150
echo "== 1. le premier commit du lot ne contient que la table"
PREMIER=$(echo "$LISTE" | head -1)
ok "$(git show --name-only --format= $PREMIER | tr '\n' ' ' | sed 's/ $//')" "$T" "fichiers de ${PREMIER:0:7}"
echo "== 2. tout fichier du diff est declare par un chemin COMPLET de la table (extensions comprises)"
N=0; ND=0
for f in $(git diff --name-only $DEPF..HEAD); do N=$((N+1)); grep -qF -- "$f" $T || { echo "    non declare : $f"; ND=$((ND+1)); }; done
ok "$ND" "0" "fichiers non declares sur $N examines"
echo "== 3. le perimetre : ni apps/client, ni migration, ni booking-admission.ts, ni e2e/"
ok "$(git diff --name-only $DEPF..HEAD | grep -cE '^apps/client/|prisma|migration|booking-admission\.ts|^e2e/')" "0" "fichiers interdits touches"
echo "    fichiers hors docs et hors autorites (a lire, pas a compter) :"
git diff --name-only $DEPF..HEAD | grep -v '^docs/' | grep -vE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS|CLAUDE)\.md$' | sed 's/^/      /'
echo "== 4. l'ordre"
LA=$(premier_touchant docs/preuves/D384/lecture-adverse/lecture-adverse.md)
CO=$(premier_touchant docs/preuves/D384/consigne.md)
RM=$(premier_touchant docs/preuves/D384/regle-de-la-mesure.md)
RP=$(premier_touchant docs/preuves/D384/regle-des-portes.md)
M1=$(premier_touchant docs/preuves/D384/mesure-avant/chemins-qui-ecrivent-la-date.md)
CC=$(premier_touchant docs/preuves/D384/mesure-avant/defaut-sur-beab3e0.md)
RG=$(premier_touchant docs/preuves/D384/rouges/rouges.md)
TS=$(premier_touchant apps/api/src/venues/quote-event-date.spec.ts)
CD=$(premier_touchant apps/api/src/venues/quote-event-date.ts)
HN=$(premier_touchant neutralisation/neutralize-r86.py)
AP=$(premier_touchant docs/preuves/D384/mesure-apres/campagnes-touchees.txt)
AA=$(premier_touchant docs/preuves/D384/audit-secrets-d384a.txt)
PT=$(premier_touchant docs/preuves/D384/portes/codes2.txt)
MD=""; for c in $LISTE; do git show --name-only --format= $c | grep -qE '^(ZWADJ_CONTINUITE|ZWADJ_BACKLOG|AGENTS|CLAUDE)\.md$' && { MD=$c; break; }; done
ok "$([ $(pos $RM) -lt $(pos $M1) ] && echo oui || echo non)" "oui" "regle de la mesure (${RM:0:7}) avant la mesure d'avant (${M1:0:7})"
ok "$([ $(pos $CC) -lt $(pos $TS) ] && echo oui || echo non)" "oui" "la mesure d'avant (defaut, ${CC:0:7}) commitee AVANT le premier test (${TS:0:7})"
ok "$([ $(pos $RG) -lt $(pos $TS) ] && echo oui || echo non)" "oui" "D334 item 5 : les pieces des rouges (${RG:0:7}) AVANT le premier commit de test (${TS:0:7})"
ok "$([ $(pos $TS) -lt $(pos $CD) ] && echo oui || echo non)" "oui" "les tests rouges (${TS:0:7}) AVANT le code de production (${CD:0:7})"
ok "$([ $(pos $CD) -lt $(pos $HN) ] && echo oui || echo non)" "oui" "le code (${CD:0:7}) avant le harnais (${HN:0:7})"
ok "$([ $(pos $HN) -lt $(pos $AP) ] && echo oui || echo non)" "oui" "le harnais (${HN:0:7}) avant les pieces d'apres (${AP:0:7})"
ok "$([ $(pos $AA) -le $(pos $AP) ] && echo oui || echo non)" "oui" "l'audit (a) (${AA:0:7}) commite avec ou avant les pieces d'apres (${AP:0:7})"
echo "    ECART DECLARE (S-n du rapport) : l'audit (a) n'a PAS precede la mesure d'avant (${M1:0:7}) : position audit $(pos $AA), mesure d'avant $(pos $M1) (pieces de texte seulement, couvertes ensuite par l'audit)"
if [ -n "$PT" ]; then ok "$([ $(pos $RP) -lt $(pos $PT) ] && echo oui || echo non)" "oui" "regle des portes (${RP:0:7}) avant les portes (${PT:0:7})"; else echo "  (portes non encore versees)"; fi
if [ -n "$MD" ]; then
  ok "$([ $(pos $LA) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "lecture adverse (${LA:0:7}) avant le premier .md d'autorite (${MD:0:7})"
  ok "$([ $(pos $CO) -lt $(pos $MD) ] && echo oui || echo non)" "oui" "consigne versee (${CO:0:7}) avant le premier .md d'autorite"
  ok "$(git show --name-only --format= $MD | tr '\n' ' ' | sed 's/ $//')" "ZWADJ_CONTINUITE.md" "la premiere ecriture d'autorite est SEULE"
  ok "$(git show $MD | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 86 (D384)\*\*')" "1" "elle porte l'arbitrage du rang 86"
  ok "$(git show $(git rev-parse $MD~1) | grep -c '^+⛔ \*\*ARBITRÉ PAR KO — LE RANG 86 (D384)\*\*')" "0" "calibration, bras negatif : le commit d'avant ne l'ouvre pas"
else
  echo "  (ecritures d'autorite : non encore ecrites — mode $MODE ; elles se verifieront au controle final)"
  ok "$([ $(pos $LA) -lt $(echo "$LISTE" | wc -l) ] && echo oui || echo non)" "oui" "la lecture adverse (${LA:0:7}) est deja commitee"
fi
echo "== 5. les extensions de la table : chacune SEULE (attendu : toutes ; les ecarts sont ECRITS au rapport, pas masques)"
SEULES=0; TOT=0
for EXT in $(git log --first-parent --format=%H -- $T | tac | tail -n +2); do TOT=$((TOT+1)); [ "$(git show --name-only --format= $EXT | tr '\n' ' ' | sed 's/ $//')" = "$T" ] && SEULES=$((SEULES+1)) || echo "    ecart : ${EXT:0:7} ne contient pas que la table"; done
ok "$SEULES" "$TOT" "extensions (commits qui touchent la table apres le premier) SEULES"
echo "== 6. la table recopiee dans ZWADJ_CONTINUITE.md est identique a la table finale"
if [ -n "$MD" ] && [ "$MODE" != "avant-clotures" ]; then
  git show HEAD:docs/preuves/D384/table-ouverture.md | tr -d '\r' > "${TMPDIR:-/tmp}/d384-table.txt"
  tr -d '\r' < ZWADJ_CONTINUITE.md | awk '/TABLE D.OUVERTURE DU RANG 86 \(D384\)/{f=1} f&&/^~~~~markdown$/{g=1;next} g&&/^~~~~$/{exit} g' > "${TMPDIR:-/tmp}/d384-table-recopiee.txt"
  ok "$(cmp -s "${TMPDIR:-/tmp}/d384-table.txt" "${TMPDIR:-/tmp}/d384-table-recopiee.txt" && echo identique || echo different)" "identique" "table recopiee (lignes $(wc -l < "${TMPDIR:-/tmp}/d384-table-recopiee.txt" | tr -d ' ') contre $(wc -l < "${TMPDIR:-/tmp}/d384-table.txt" | tr -d ' '))"
else
  echo "  (non encore applicable : la table se recopie aux ecritures de cloture)"
fi
echo "== 7. regle 1 d) : les S-n de la session (a partir de S-573) du rapport et de la section D384 sont deux listes egales"
if [ -n "$MD" ] && [ "$MODE" != "avant-clotures" ] && [ -f "$RAPPORT" ]; then
  tr -d '\r' < ZWADJ_CONTINUITE.md | awk '/^## Session des 11 et 12\/12\/2026 — D384/{f=1;next} f&&/^## Session/{exit} f' > "${TMPDIR:-/tmp}/d384-section.txt"
  SECT=$(grep -oE 'S-[0-9]+' "${TMPDIR:-/tmp}/d384-section.txt" | sed 's/S-//' | awk '$1>=573' | sort -un | tr '\n' ' ' | sed 's/ $//')
  REPT=$(tr -d '\r' < "$RAPPORT" | grep -oE 'S-[0-9]+' | sed 's/S-//' | awk '$1>=573' | sort -un | tr '\n' ' ' | sed 's/ $//')
  echo "    section : [$SECT] ; rapport : [$REPT]"
  ok "$REPT" "$SECT" "S-n du rapport (examines : $(echo $REPT | wc -w | tr -d ' ')) = S-n de la section (examines : $(echo $SECT | wc -w | tr -d ' '))"
  ok "$([ -n "$SECT" ] && echo non-vide || echo vide)" "non-vide" "la liste n'est pas vide (un zero sur zero element n'est pas une mesure, D290)"
else
  echo "  (non encore applicable : la section et le rapport s'ecrivent aux ecritures de cloture)"
fi
echo "== 8. bilan : $KO condition(s) manquee(s)"
echo "== 9. l'arbre"
ok "$(git status --short | wc -l | tr -d ' ')" "0" "lignes de git status --short"
ok "$(git stash list | wc -l | tr -d ' ')" "0" "stash"
exit $KO
